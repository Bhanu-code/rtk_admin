// src/utils/productMedia.ts
// Uploads for the Add and Edit product forms, and the Ratna Kuthi product details card.
import html2canvas from "html2canvas";
import { userRequest } from "@/utils/requestMethods";
import logoUrl from "@/assets/logo.jpeg";

// ─── Upload ───────────────────────────────────────────────────────────────────

/**
 * Uploads a file straight to S3 and returns its key. Throws if any step fails, so a
 * product is never saved pointing at a file that isn't there.
 */
export async function uploadToS3(file: File, field: string): Promise<string> {
  const failed = new Error(`Could not upload ${file.name}. Please try again.`);

  const res: any = await userRequest({
    url: "/product/presign",
    method: "POST",
    data: { filename: file.name, contentType: file.type, field },
  });
  if (!res?.data?.presignedUrl) throw failed;

  const put = await fetch(res.data.presignedUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  }).catch(() => null);
  if (!put?.ok) throw failed;

  return res.data.objectKey;
}

/** userRequest can return an error instead of throwing it */
export function assertSaved(res: any, fallback: string) {
  if (res?.status >= 200 && res.status < 300) return;
  const data = res?.response?.data;
  throw new Error(data?.message || data?.error || fallback);
}

// ─── Product details card ─────────────────────────────────────────────────────
// Shown to customers when there is no lab certificate. It lists what the shop entered,
// so it must not look like a lab report: no lab name, signature or certificate number.

const escapeHtml = (value: unknown) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function detailsCardHtml(fd: Record<string, any>, logo: string, photo: string | null): string {
  const size = Number(fd.length) && Number(fd.width) && Number(fd.height)
    ? `${fd.length} × ${fd.width} × ${fd.height} mm` : "";
  const rows = [
    ["Weight", Number(fd.weight_ratti) ? `${fd.weight_ratti} ratti (${fd.weight_carat} carat)` : ""],
    ["Shape and cut", fd.shape_cut],
    ["Colour", fd.color],
    ["Transparency", fd.transparency],
    ["Dimensions", size],
    ["Origin", fd.origin],
    ["Treatment", fd.treatment],
    ["Species", fd.species],
    ["Variety", fd.variety],
    ["Refractive index", fd.ref_index],
    ["Specific gravity", fd.sp_gravity],
    ["Hardness", fd.hardness],
    ["Inclusion", fd.inclusion],
  ]
    .filter(([, value]) => String(value ?? "").trim())
    .map(([label, value]) => `
      <div style="display:flex;border-bottom:1px solid #eee;padding:5px 0;font-size:12px;line-height:1.4">
        <span style="width:130px;color:#555">${label}</span>
        <span style="flex:1;color:#111;font-weight:600">${escapeHtml(value)}</span>
      </div>`)
    .join("");

  return `
    <div style="width:720px;font-family:Arial,Helvetica,sans-serif;background:#fff;color:#111;border:2px solid #15803d;box-sizing:border-box">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 20px;border-bottom:2px solid #15803d">
        <img src="${logo}" alt="Ratna Kuthi" style="height:80px;width:80px;object-fit:contain" />
        <div style="text-align:right">
          <div style="font-size:18px;font-weight:700">Product Details</div>
          <div style="font-size:13px;color:#555;margin-top:4px">${escapeHtml(fd.name || "")}</div>
        </div>
      </div>
      <div style="display:flex;padding:16px 20px;min-height:280px">
        <div style="width:400px;padding-right:20px;box-sizing:border-box">${rows}</div>
        <div style="flex:1;display:flex;align-items:center;justify-content:center">
          ${photo ? `<img src="${photo}" alt="" style="max-width:260px;max-height:260px" />` : ""}
        </div>
      </div>
      <div style="padding:10px 20px;background:#f3f4f6;font-size:11px;color:#444;text-align:center">
        Details provided by Ratna Kuthi. This is not a laboratory certificate.
      </div>
    </div>`;
}

/** Loads an image as a data URL, so it can be drawn on a canvas. Null if it can't be read. */
async function toDataUrl(source: string | File | null): Promise<string | null> {
  if (!source) return null;
  try {
    let blob: Blob;
    if (source instanceof File) blob = source;
    else {
      // no-store: a copy cached from an <img> tag has no CORS headers and would be refused
      const res = await fetch(source, { cache: "no-store" });
      if (!res.ok) return null;
      blob = await res.blob();
    }
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function createDetailsCard(fd: Record<string, any>, photo: string | File | null): Promise<File> {
  const container = document.createElement("div");
  Object.assign(container.style, { position: "fixed", top: "0", left: "-10000px", width: "720px" });
  container.innerHTML = detailsCardHtml(fd, (await toDataUrl(logoUrl)) ?? "", await toDataUrl(photo));
  document.body.appendChild(container);

  try {
    await Promise.all([...container.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
    const canvas = await html2canvas(container.firstElementChild as HTMLElement, {
      scale: 2, backgroundColor: "#ffffff", width: 720, windowWidth: 720,
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
    if (!blob) throw new Error("empty image");
    return new File([blob], "details-card.jpg", { type: "image/jpeg" });
  } catch {
    throw new Error("Could not create the product details card. Please try again.");
  } finally {
    container.remove();
  }
}
