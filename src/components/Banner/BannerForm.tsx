import React, { useState, ChangeEvent } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { userRequest } from '@/utils/requestMethods';
import { smallPhoto } from "@/utils/photos";

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl?: string;
}

interface BannerFormProps {
  banner?: Partial<Banner>;
  onSuccess: () => void;
}

type UploadStatus = 'idle' | 'presigning' | 'uploading' | 'saving' | 'done' | 'error';

const BannerForm: React.FC<BannerFormProps> = ({ banner, onSuccess }) => {
  const [title, setTitle]               = useState<string>(banner?.title || '');
  const [subtitle, setSubtitle]         = useState<string>(banner?.subtitle || '');
  const [image, setImage]               = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(banner?.imageUrl || null);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [errorMsg, setErrorMsg]         = useState<string>('');


  const isLoading = ['presigning', 'uploading', 'saving'].includes(uploadStatus);
  const isEdit    = Boolean(banner?.id);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setUploadStatus('idle');
    setErrorMsg('');
  };

  // Step 1: Get presigned PUT URL from our API
  const getPresignedUrl = async (file: File): Promise<{ presignedUrl: string; objectKey: string }> => {
    const res = await userRequest({
      url: '/banner/presign',
      method: 'POST',
      data: { filename: file.name, contentType: file.type },
    });
    return res.data; // { presignedUrl, objectKey }
  };

  // Step 2: PUT file bytes directly to S3 using the presigned URL
  const uploadToS3 = async (presignedUrl: string, file: File): Promise<void> => {
    const res = await fetch(presignedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!res.ok) {
      throw new Error('Could not upload the photo. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      let objectKey: string | undefined;

      if (image) {
        // Step 1 — get presigned URL
        setUploadStatus('presigning');
        const { presignedUrl, objectKey: key } = await getPresignedUrl(image);
        objectKey = key;

        // Step 2 — upload directly to S3
        setUploadStatus('uploading');
        await uploadToS3(presignedUrl, image);
      }

      // Step 3 — save to DB via our API
      setUploadStatus('saving');

      if (isEdit) {
        // PUT — only send objectKey if a new image was selected
        await userRequest({
          url: `/banner/${banner!.id}`,
          method: 'PUT',
          data: {
            ...(objectKey !== undefined && { objectKey }),
            title: title.trim(),
            subtitle: subtitle.trim(),
          },
        });
      } else {
        // POST — objectKey is required for new banners
        if (!objectKey) {
          setErrorMsg('Please select an image.');
          setUploadStatus('error');
          return;
        }
        await userRequest({
          url: '/banner',
          method: 'POST',
          data: { objectKey, title: title.trim(), subtitle: subtitle.trim() },
        });
      }

      setUploadStatus('done');
      toast.success('Banner saved');
      onSuccess();
    } catch (error: any) {
      setErrorMsg(error.message);
      setUploadStatus('error');
    }
  };

  const statusLabel: Record<UploadStatus, string> = {
    idle:       'Save Banner',
    presigning: 'Preparing upload...',
    uploading:  'Uploading image...',
    saving:     'Saving...',
    done:       'Saved!',
    error:      'Try again',
  };

  return (
    <Card className="w-full border-0 bg-transparent shadow-none">
      <CardContent className="p-0">
        <h2 className="text-xl font-semibold mb-6 text-slate-100">
          {isEdit ? 'Edit Banner' : 'Create New Banner'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-slate-300">Title (optional)</Label>
            <Input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Leave empty if the photo already has text on it"
              className="bg-slate-950 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
            />
          </div>

          {/* Subtitle */}
          <div className="space-y-2">
            <Label htmlFor="subtitle" className="text-slate-300">Subtitle (optional)</Label>
            <Input
              id="subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Shown under the title"
              className="bg-slate-950 border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500"
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <Label className="text-slate-300">Banner Image {!isEdit && <span className="text-red-400">*</span>}</Label>
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <label
                  htmlFor="image"
                  className="flex flex-col items-center justify-center w-full p-6 border border-dashed border-white/10 rounded-xl bg-slate-950 hover:border-indigo-500/50 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <input
                    id="image"
                    type="file"
                    onChange={handleImageChange}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                  />
                  <Upload className="h-7 w-7 text-slate-500 mb-2" />
                  <span className="text-sm text-slate-400">
                    {image ? image.name : 'Click to upload image'}
                  </span>
                  <span className="text-xs text-slate-600 mt-1">Wide photos, about 1920 × 800, look best</span>
                </label>
              </div>

              {imagePreview && (
                <div className="w-28 h-28 shrink-0 rounded-xl overflow-hidden border border-white/10">
                  <img
                    src={smallPhoto(imagePreview, 320)}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Upload progress indicator */}
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-indigo-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              {statusLabel[uploadStatus]}
            </div>
          )}

          {/* Error message */}
          {uploadStatus === 'error' && errorMsg && (
            <div className="flex items-center gap-2 text-sm text-red-400">
              <XCircle className="h-4 w-4" />
              {errorMsg}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onSuccess()}
              disabled={isLoading}
              className="border-white/10 bg-transparent text-slate-300 hover:bg-white/5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {statusLabel[uploadStatus]}
                </>
              ) : uploadStatus === 'done' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Saved!
                </>
              ) : (
                isEdit ? 'Update Banner' : 'Save Banner'
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default BannerForm;