/** Uploads a profile photo to ImgBB and returns its public URL. Shared by register + edit-profile. */
export async function uploadPhotoToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Photo upload is not configured (missing ImgBB API key). Please set NEXT_PUBLIC_IMGBB_API_KEY or remove the photo.",
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: "POST",
    body: formData,
  });
  const payload: unknown = await response.json().catch(() => null);
  const url =
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    payload.data &&
    typeof payload.data === "object" &&
    "url" in payload.data &&
    typeof payload.data.url === "string"
      ? payload.data.url
      : null;

  if (!response.ok || !url) {
    throw new Error("Photo upload failed. Please try a different image or continue without a photo.");
  }
  return url;
}
