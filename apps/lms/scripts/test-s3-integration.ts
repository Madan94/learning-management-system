/**
 * Test script to verify S3 integration
 * Run from apps/lms: npx tsx --env-file=.env.local scripts/test-s3-integration.ts
 */

import { S3Client, HeadBucketCommand, GetObjectCommand } from "@aws-sdk/client-s3"
import { getPublicUrl, getS3StoragePath, uploadFileToS3, deleteFileFromS3 } from "../lib/aws/s3"
import { awsClientConfig } from "../lib/aws/config"

const s3Client = new S3Client(awsClientConfig)

async function testS3Connection() {
  console.log("🔍 Testing S3 Connection...\n")

  try {
    // Verify the configured bucket without requiring access to other buckets.
    console.log("1. Testing bucket access...")
    const bucketName = process.env.AWS_S3_BUCKET_NAME
    if (!bucketName) {
      console.error("❌ AWS_S3_BUCKET_NAME environment variable not set")
      throw new Error("AWS_S3_BUCKET_NAME is required")
    }

    await s3Client.send(new HeadBucketCommand({ Bucket: bucketName }))
    console.log(`✅ Bucket "${bucketName}" found\n`)

    // Test 3: Test path generation
    console.log("2. Testing path generation...")
    const testPath = getS3StoragePath("video", "test-user-id", "test-video.mp4", "course-123/lesson-456")
    console.log(`✅ Generated path: ${testPath}\n`)

    // Test 4: Test public URL generation
    console.log("3. Testing URL generation...")
    const testUrl = getPublicUrl(testPath)
    console.log(`✅ Generated URL: ${testUrl}\n`)

    // Test 5: Test file upload (small test file)
    console.log("4. Testing file upload...")
    const testContent = Buffer.from("This is a test file for S3 integration")
    const uploadPath = getS3StoragePath("video", "test-user-id", "test-upload.txt", "test-course")
    
    try {
      const { key, url } = await uploadFileToS3(testContent, uploadPath, "text/plain")
      console.log(`✅ File uploaded successfully!`)
      console.log(`   Key: ${key}`)
      console.log(`   URL: ${url}\n`)

      // Test 6: Verify file is accessible
      console.log("5. Testing file access...")
      const getCommand = new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
      const fileResponse = await s3Client.send(getCommand)
      console.log(`✅ File is accessible!`)
      console.log(`   Content-Type: ${fileResponse.ContentType}\n`)

      // Test 7: Clean up test file
      console.log("6. Cleaning up test file...")
      await deleteFileFromS3(key)
      console.log(`✅ Test file deleted\n`)

    } catch (uploadError: any) {
      console.error(`❌ Upload failed: ${uploadError.message}`)
      if (uploadError.message?.includes("Access Denied")) {
        console.log("   Check your IAM user permissions")
      }
      throw uploadError
    }

    // Test 8: Environment variables check
    console.log("7. Checking environment variables...")
    const requiredVars = [
      "AWS_REGION",
      "AWS_S3_BUCKET_NAME",
    ]
    const missingVars = requiredVars.filter(varName => !process.env[varName])
    
    if (missingVars.length > 0) {
      console.error(`❌ Missing environment variables: ${missingVars.join(", ")}`)
      console.log("   Please add them to your .env.local file")
      throw new Error(`Missing environment variables: ${missingVars.join(", ")}`)
    }
    console.log("✅ All required environment variables are set\n")

    // Test 9: CloudFront check (optional)
    if (process.env.AWS_CLOUDFRONT_DOMAIN) {
      console.log("8. CloudFront configuration detected...")
      const cloudfrontUrl = getPublicUrl(testPath)
      if (cloudfrontUrl.includes(process.env.AWS_CLOUDFRONT_DOMAIN)) {
        console.log(`✅ CloudFront URL generation working`)
        console.log(`   CloudFront domain: ${process.env.AWS_CLOUDFRONT_DOMAIN}\n`)
      }
    } else if (process.env.AWS_MEDIA_PROXY === "true") {
      console.log("8. Media delivery uses the LMS streaming endpoint (S3 remains private)\n")
    } else {
      console.log("8. CloudFront not configured (optional)")
      console.log("   Videos will be served directly from S3\n")
    }

    console.log("🎉 All S3 integration tests passed!")
    console.log("\nNext steps:")
    console.log("1. Test video upload in the course builder")
    console.log("2. Verify video playback in the learning interface")
    console.log("3. Check CloudWatch for any errors")

  } catch (error: any) {
    process.exitCode = 1
    console.error("❌ S3 connection failed:", error.message)
    if (error.message?.includes("credentials")) {
      console.log("\n💡 Tips:")
      console.log("   - Check your AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY")
      console.log("   - Verify the IAM user has S3 permissions")
    }
    if (error.message?.includes("region")) {
      console.log("\n💡 Tips:")
      console.log("   - Check your AWS_REGION environment variable")
      console.log("   - Ensure the region matches your bucket region")
    }
  }
}

// Run the test
testS3Connection()
