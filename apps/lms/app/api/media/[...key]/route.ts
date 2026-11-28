import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { NextResponse } from "next/server"
import { awsClientConfig } from "@/lib/aws/config"
import { isPublicMediaKey } from "@/lib/aws/media-access"

const s3 = new S3Client(awsClientConfig)
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Range, Content-Length, ETag",
}
type Context = { params: Promise<{ key: string[] }> }

async function serve(request: Request, { params }: Context) {
  const key = (await params).key.join("/")
  if (!isPublicMediaKey(key)) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: corsHeaders })
  }
  const bucket = process.env.AWS_S3_BUCKET_NAME
  if (!bucket) {
    return NextResponse.json({ error: "Storage is not configured" }, { status: 503, headers: corsHeaders })
  }
  try {
    const input = { Bucket: bucket, Key: key, Range: request.headers.get("range") || undefined }
    const isHead = request.method === "HEAD"
    const object = isHead
      ? await s3.send(new HeadObjectCommand(input))
      : await s3.send(new GetObjectCommand(input))
    const headers = new Headers({
      ...corsHeaders,
      "Content-Type": object.ContentType || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    })
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength))
    if (object.ContentRange) headers.set("Content-Range", object.ContentRange)
    if (object.ETag) headers.set("ETag", object.ETag)
    const body = !isHead && "Body" in object ? object.Body?.transformToWebStream() : null
    return new NextResponse(body, { status: object.ContentRange ? 206 : 200, headers })
  } catch (error: unknown) {
    const name = error instanceof Error ? error.name : ""
    const status = name === "NoSuchKey" || name === "NotFound" ? 404
      : name === "InvalidRange" ? 416 : 502
    console.error("Media delivery failed", { key, error: name })
    return NextResponse.json({ error: "Unable to load media" }, { status, headers: corsHeaders })
  }
}

export const GET = serve
export const HEAD = serve
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders })
}
