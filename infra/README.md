# AWS setup for CIT LMS

The template provisions:

- A private S3 bucket with upload CORS rules and encryption
- A MediaConvert service role restricted to the LMS bucket
- An application role for bucket access and video jobs in the selected region
- A dedicated IAM identity that can assume the application role
- Optional CloudFront delivery with origin access control

The examples use Mumbai (`ap-south-1`). They create real AWS resources.

## 1. Authenticate an administrative profile

Use a configured AWS CLI v2 administrative identity. For browser-based AWS CLI login:

```bash
aws login --profile cit-lms-admin --region us-east-1
```

The sign-in region can differ from the region containing storage and video resources. IAM Identity Center users can use their organization's SSO configuration instead.

## 2. Deploy the stack

Run from the repository root:

```bash
aws cloudformation deploy \
  --stack-name cit-lms-local \
  --template-file infra/aws.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides EnableCloudFront=false \
  --region ap-south-1 \
  --profile cit-lms-admin
```

Read the resulting resource names:

```bash
aws cloudformation describe-stacks \
  --stack-name cit-lms-local \
  --region ap-south-1 \
  --profile cit-lms-admin \
  --query 'Stacks[0].Outputs' \
  --output table
```

The outputs include `BucketName`, `ApplicationRoleArn`, `ApplicationIdentityName`, and `MediaConvertRoleArn`.

## 3. Configure local application access

For local development, create an access key for the IAM user named by `ApplicationIdentityName`. Store it in a local AWS profile:

```bash
aws configure --profile cit-lms-identity
```

Enter that identity's access key and secret, set the region to `ap-south-1`, and choose `json` output. The identity is allowed only to assume the application's role.

Add the following to `~/.aws/config`, replacing the role ARN with the `ApplicationRoleArn` output:

```ini
[profile cit-lms-app]
role_arn = YOUR_APPLICATION_ROLE_ARN
source_profile = cit-lms-identity
region = ap-south-1
role_session_name = cit-lms-local-app
```

Verify the role:

```bash
aws sts get-caller-identity --profile cit-lms-app
```

Set the LMS environment values:

```dotenv
AWS_REGION=ap-south-1
AWS_PROFILE=cit-lms-app
AWS_S3_BUCKET_NAME=YOUR_BUCKET_NAME
AWS_MEDIACONVERT_ROLE_ARN=YOUR_MEDIACONVERT_ROLE_ARN
AWS_MEDIA_PROXY=true
```

Leave the explicit access-key variables blank when using this profile. Credentials stay in the local AWS configuration, outside the repository. On a hosted server, use an attached IAM role or the hosting platform's credential provider.

## Media delivery

With `AWS_MEDIA_PROXY=true`, the LMS streams course images and video through `/api/media/`. The route supports video byte ranges and HLS segments. Downloadable resources and issued certificates use authenticated routes.

The bucket blocks public S3 access. Its CORS rules allow the local application origins; add your deployed origins to the template before hosting publicly.

## Optional CloudFront

After AWS verifies the account for CloudFront, deploy the same stack with:

```bash
aws cloudformation deploy \
  --stack-name cit-lms-local \
  --template-file infra/aws.yaml \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides EnableCloudFront=true \
  --region ap-south-1 \
  --profile cit-lms-admin
```

Set `AWS_CLOUDFRONT_DOMAIN` to the `CloudFrontDomain` output, then rebuild and restart the application. The origin policy permits course media and denies resources and issued certificates.

## MediaConvert activation

Automatic HLS conversion requires MediaConvert activation in the selected region. The IAM role alone does not activate the AWS service. MP4 playback through the LMS remains available when conversion is unavailable.

## Resource retention

The bucket is retained when the stack is deleted to protect uploaded files. Deleting the stack can also leave an IAM user requiring manual cleanup if it still has locally created access keys. Remove unused keys and resources deliberately when retiring a deployment.
