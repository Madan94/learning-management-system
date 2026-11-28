// These paths contain images and video used by the course UI. Downloadable
// resources and issued certificates use authenticated routes instead.
export function isPublicMediaKey(key: string): boolean {
  if (key.split("/").some((part) => part === "." || part === "..")) return false
  if (key.includes("/resources/") || key.includes("/certificate/certificate-")) return false
  if (/^profile\/[^/]+\/avatar-[^/]+$/.test(key)) return true
  if (!key.startsWith("courses/")) return false
  return /\/(?:thumbnail-|preview-video-|video-|lesson-)[^/]+$/.test(key)
    || key.includes("/hls/")
    || /\/(?:quiz-images|quiz)\/[^/]+$/.test(key)
    || /\/certificate\/(?:template-|signature-)[^/]+$/.test(key)
}
