# scanner/tasks.py
import celery
import boto3
import time
import os
from pathlib import Path
from scanner import models

def _load_dotenv_if_present():
    # Minimal .env loader (avoids extra dependency)
    env_path = Path(__file__).resolve().parents[2] / '.env'
    env_path = Path(__file__).resolve().parents[1] / '.env'
    if env_path.exists():
        with env_path.open('r', encoding='utf-8') as file:
            for line in file:
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                if '=' in line:
                    key, value = line.split('=', 1)
                    key = key.strip()
                    value = value.strip().strip('"').strip("'")
                    os.environ.setdefault(key, value)

_load_dotenv_if_present()

AWS_ACCESS_KEY_ID = os.getenv('AWS_ACCESS_KEY_ID')
AWS_SECRET_ACCESS_KEY = os.getenv('AWS_SECRET_ACCESS_KEY')
AWS_REGION = os.getenv('AWS_REGION', 'us-east-1')
AWS_S3_BUCKET = os.getenv('AWS_S3_BUCKET', 'my-bucket1000-23')

# Initialize AWS Textract client
textract_client = boto3.client(
        'textract',
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION
    )

# Initialize AWS S3 client
s3_client = boto3.client(
        's3',
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION
    )

def upload_file_to_s3(file):
    s3_bucket_name = AWS_S3_BUCKET
    file_name = file.name
    
    s3_client.upload_fileobj(file, s3_bucket_name, file_name)
    return f'https://{s3_bucket_name}.s3.amazonaws.com/{file_name}'

@celery.shared_task
def process_document(document_id):
    document = models.Document.objects.get(id=document_id)
    file = document.image

    # Upload file to S3 and get the URL
    s3_url = upload_file_to_s3(file)
    
    # Determine file type and extract text
    file_name = file.name
    if file_name.lower().endswith(('.png', '.jpg', '.jpeg')):
        extracted_text = extract_text_from_image(file)
    elif file_name.lower().endswith('.pdf'):
        extracted_text = extract_text_from_pdf(file)
    else:
        extracted_text = 'Unsupported file type'

    # Save extracted text
    document.extracted_text = extracted_text
    document.save()
    return document_id

def extract_text_from_image(image):
    with image.open('rb') as document:
        response = textract_client.detect_document_text(Document={'Bytes': document.read()})
    
    extracted_text = ''
    for item in response['Blocks']:
        if item['BlockType'] == 'LINE':
            extracted_text += item['Text'] + '\n'
    
    return extracted_text

def extract_text_from_pdf(pdf):
    s3_bucket_name = AWS_S3_BUCKET
    s3_key = pdf.name  # Use the file name directly
    
    response = textract_client.start_document_text_detection(DocumentLocation={'S3Object': {'Bucket': s3_bucket_name, 'Name': s3_key}})
    job_id = response['JobId']

    while True:
        response = textract_client.get_document_text_detection(JobId=job_id)
        status = response['JobStatus']
        if status in ['SUCCEEDED', 'FAILED']:
            break
        time.sleep(5)

    extracted_text = ''
    for item in response['Blocks']:
        if item['BlockType'] == 'LINE':
            extracted_text += item['Text'] + '\n'

    return extracted_text