// src/components/CertificateSection.tsx
// Top of the Certificate tab in the Add and Edit product forms.
import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
import logoUrl from "@/assets/logo.jpeg";
import { detailsCardHtml } from "@/utils/productMedia";
import { smallPhoto } from "@/utils/photos";

interface Props {
  formData: Record<string, any>;
  photo: File | string | null;
  /** A newly chosen certificate, or the saved one's URL */
  certificate: File | string | null;
  onCertificate: (file: File | null) => void;
  onNumber: (value: string) => void;
}

const useSrc = (value: File | string | null) => {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!(value instanceof File)) { setSrc(value); return; }
    const url = URL.createObjectURL(value);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  return src;
};

const CertificateSection = ({ formData, photo, certificate, onCertificate, onNumber }: Props) => {
  const photoSrc = useSrc(photo);
  const certificateSrc = useSrc(certificate);

  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WebP image");
      return;
    }
    onCertificate(file);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-slate-300 pb-2 border-b border-white/5">
        {certificateSrc ? "Lab certificate" : "Product details card"}
      </p>
      <p className="text-xs text-slate-400">
        {certificateSrc
          ? "Customers see this as the lab certificate."
          : "Customers see this card, made from the fields below. If a lab has tested this stone, upload its certificate instead."}
      </p>

      <div className="border border-white/5 rounded-xl p-3 bg-white/[0.02] overflow-auto">
        {certificateSrc ? (
          <img src={smallPhoto(certificateSrc, 1080)} alt="Lab certificate" className="mx-auto max-h-[420px] object-contain" />
        ) : (
          <div
            className="mx-auto w-[720px]"
            // Values are escaped in detailsCardHtml
            dangerouslySetInnerHTML={{ __html: detailsCardHtml(formData, logoUrl, photoSrc) }}
          />
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-sm text-slate-200 hover:bg-white/5 cursor-pointer">
          <Upload className="h-4 w-4" />
          {certificateSrc ? "Replace certificate" : "Upload lab certificate"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={choose} />
        </label>
        {certificateSrc && (
          <>
            <button type="button" onClick={() => onCertificate(null)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/30 text-sm text-red-400 hover:bg-red-500/10">
              <X className="h-4 w-4" /> Remove
            </button>
            <label className="text-xs text-slate-400">
              <span className="block mb-1.5">Certificate no. (as printed on it)</span>
              <input
                value={formData.certificate_no}
                onChange={(e) => onNumber(e.target.value)}
                className="bg-white/5 border border-white/10 text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500/50"
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
};

export default CertificateSection;
