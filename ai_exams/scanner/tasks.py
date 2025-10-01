# scanner/tasks.py
import celery
import boto3
import time
import os
import json
from pathlib import Path
from openai import OpenAI
from django.conf import settings

def _load_dotenv_if_present():
    # Minimal .env loader (avoids extra dependency)
    # Try multiple possible locations for .env file
    possible_paths = [
        Path(__file__).resolve().parents[1] / '.env',  # ai_exams/.env
        Path(__file__).resolve().parents[2] / '.env',  # project_root/.env
    ]
    
    for env_path in possible_paths:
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
            break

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
    from scanner import models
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


@celery.shared_task
def analyze_text_with_openai(analysis_id):
    """
    Analyze text using OpenAI to find errors and suggest enhancements
    """
    try:
        from scanner import models
        analysis = models.TextAnalysis.objects.get(id=analysis_id)
        
        # Get OpenAI API key from settings or environment
        api_key = getattr(settings, 'OPENAI_API_KEY', None) or os.getenv('OPENAI_API_KEY')
        
        if not api_key:
            raise ValueError("OpenAI API key not found in settings or environment variables")
        
        # Initialize OpenAI client
        client = OpenAI(api_key=api_key)
        
        # Create the prompt for text comparison and analysis
        if analysis.correct_text:
            prompt = f"""
            Please perform a detailed comparison between the extracted text and the correct reference text. Your task is to identify ALL differences and errors, then provide a fully corrected version of the extracted text that addresses all issues.

            1. **Exact word differences**: When words or phrases in the extracted text are different from the correct text
            2. **Spelling errors**: Incorrectly spelled words
            3. **Grammar and punctuation errors**: Grammar issues, missing/extra punctuation
            4. **Content differences**: Any changes in meaning or facts
            5. **Formatting differences**: Line breaks, capitalization, spacing

            For each difference you find, classify it appropriately and provide the exact text from both versions.

            Most importantly, create the "analyzed_text" as the extracted text with ALL identified differences, errors, and potential enhancements applied to produce a fully corrected, coherent paragraph that matches the correct reference text as closely as possible while maintaining readability.

            Return your response in JSON format with the following structure:
            {{
                "analyzed_text": "the fully corrected version of the extracted text with all errors addressed and differences resolved",
                "differences_found": [
                    {{
                        "type": "word_difference/spelling_error/grammar_error/content_change/formatting",
                        "extracted": "exact text from extracted document",
                        "correct": "exact corresponding text from correct document",
                        "explanation": "clear description of what was wrong and how it differs"
                    }}
                ],
                "errors_found": [
                    {{
                        "type": "grammar/spelling/punctuation/formatting",
                        "original": "original text with error",
                        "corrected": "corrected text",
                        "explanation": "explanation of the error"
                    }}
                ],
                "enhancements": [
                    {{
                        "type": "clarity/style/structure/vocabulary",
                        "suggestion": "specific enhancement suggestion",
                        "explanation": "why this enhancement would improve the text"
                    }}
                ]
            }}

            IMPORTANT: Be thorough and systematic. Compare the texts word by word and identify every difference, no matter how small. Then, ensure the analyzed_text incorporates all corrections to create a perfect corrected paragraph.

            Extracted Text (from document):
            {analysis.original_text}

            Correct Reference Text:
            {analysis.correct_text}
            """
        else:
            # Fallback to original analysis if no correct text
            prompt = f"""
            Please analyze the following text for errors and enhancements. Return your response in JSON format with the following structure:
            {{
                "analyzed_text": "corrected version of the text",
                "errors_found": [
                    {{
                        "type": "grammar/spelling/punctuation/formatting",
                        "original": "original text with error",
                        "corrected": "corrected text",
                        "explanation": "explanation of the error"
                    }}
                ],
                "enhancements": [
                    {{
                        "type": "clarity/style/structure/vocabulary",
                        "suggestion": "specific enhancement suggestion",
                        "explanation": "why this enhancement would improve the text"
                    }}
                ]
            }}

            Text to analyze:
            {analysis.original_text}
            """
        
        # Make API call to OpenAI
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a professional text editor and proofreader. Analyze text for errors and suggest improvements. Always respond with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )
        
        # Parse the response
        response_content = response.choices[0].message.content
        
        # Try to parse JSON response
        try:
            # Clean the response content - remove markdown code blocks if present
            cleaned_content = response_content.strip()
            if cleaned_content.startswith('```json'):
                cleaned_content = cleaned_content[7:]  # Remove ```json
            if cleaned_content.endswith('```'):
                cleaned_content = cleaned_content[:-3]  # Remove ```
            cleaned_content = cleaned_content.strip()
            
            result = json.loads(cleaned_content)

            # Update the analysis object
            analysis.analyzed_text = result.get('analyzed_text', analysis.original_text)
            analysis.errors_found = result.get('errors_found', [])
            analysis.enhancements = result.get('enhancements', [])

            # Handle differences_found if present (store in errors_found for now, or we could add a new field)
            if 'differences_found' in result:
                # Merge differences_found into errors_found for backward compatibility
                differences = result.get('differences_found', [])
                for diff in differences:
                    analysis.errors_found.append({
                        "type": f"difference-{diff.get('type', 'unknown')}",
                        "original": diff.get('extracted', ''),
                        "corrected": diff.get('correct', ''),
                        "explanation": diff.get('explanation', '')
                    })

            analysis.save()
            
            return analysis_id
            
        except json.JSONDecodeError:
            # If JSON parsing still fails, try to extract just the analyzed_text
            try:
                # Look for analyzed_text in the response
                import re
                match = re.search(r'"analyzed_text":\s*"([^"]*)"', response_content)
                if match:
                    analysis.analyzed_text = match.group(1)
                else:
                    # Fallback: use original text
                    analysis.analyzed_text = analysis.original_text
                
                analysis.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response as JSON, but extracted corrected text"}]
                analysis.enhancements = []
                analysis.save()
                return analysis_id
            except:
                # Final fallback
                analysis.analyzed_text = analysis.original_text
                analysis.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response"}]
                analysis.enhancements = []
                analysis.save()
                return analysis_id
            
    except Exception as e:
        # Handle any errors
        try:
            from scanner import models
            analysis = models.TextAnalysis.objects.get(id=analysis_id)
            analysis.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": f"Error during analysis: {str(e)}"}]
            analysis.enhancements = []
            analysis.save()
        except:
            pass
        raise e


@celery.shared_task
def enhance_text_with_openai(text):
    """
    Enhance text using OpenAI to make it more professional and grammatically correct
    """
    try:
        # Get OpenAI API key from settings or environment
        api_key = getattr(settings, 'OPENAI_API_KEY', None) or os.getenv('OPENAI_API_KEY')

        if not api_key:
            raise ValueError("OpenAI API key not found in settings or environment variables")

        # Initialize OpenAI client
        client = OpenAI(api_key=api_key)

        # Create the prompt for text enhancement
        prompt = f"""
        Please enhance the following text to make it more professional, grammatically correct, and well-structured. Focus on:

        1. **Grammar and spelling corrections**: Fix any grammatical errors, typos, and spelling mistakes
        2. **Professional tone**: Improve the language to sound more formal and professional
        3. **Clarity and structure**: Organize the content logically, improve sentence structure, and ensure smooth flow
        4. **Vocabulary enhancement**: Use more appropriate and sophisticated vocabulary where suitable
        5. **Punctuation and formatting**: Ensure proper punctuation, capitalization, and formatting

        Return your response in JSON format with the following structure:
        {{
            "enhanced_text": "the fully enhanced and corrected version of the text",
            "errors_found": [
                {{
                    "type": "grammar/spelling/punctuation/formatting",
                    "original": "original text with error",
                    "corrected": "corrected text",
                    "explanation": "explanation of the error and correction"
                }}
            ],
            "enhancements": [
                {{
                    "type": "clarity/style/structure/vocabulary/tone",
                    "original": "original text segment",
                    "improved": "improved text segment",
                    "explanation": "why this enhancement improves the text"
                }}
            ]
        }}

        IMPORTANT: Provide a complete, coherent enhanced version of the entire text. Be thorough but preserve the original meaning and intent.

        Text to enhance:
        {text}
        """

        # Make API call to OpenAI
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a professional editor and copywriter. Enhance text to be more professional and grammatically correct. Always respond with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )

        # Parse the response
        response_content = response.choices[0].message.content

        # Try to parse JSON response
        try:
            # Clean the response content - remove markdown code blocks if present
            cleaned_content = response_content.strip()
            if cleaned_content.startswith('```json'):
                cleaned_content = cleaned_content[7:]  # Remove ```json
            if cleaned_content.endswith('```'):
                cleaned_content = cleaned_content[:-3]  # Remove ```
            cleaned_content = cleaned_content.strip()

            result = json.loads(cleaned_content)

            return result

        except json.JSONDecodeError:
            # If JSON parsing fails, try to extract just the enhanced_text
            try:
                # Look for enhanced_text in the response
                import re
                match = re.search(r'"enhanced_text":\s*"([^"]*)"', response_content)
                if match:
                    enhanced_text = match.group(1)
                else:
                    # Fallback: return original text
                    enhanced_text = text

                return {
                    "enhanced_text": enhanced_text,
                    "errors_found": [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response as JSON, but extracted enhanced text"}],
                    "enhancements": []
                }
            except:
                # Final fallback
                return {
                    "enhanced_text": text,
                    "errors_found": [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response"}],
                    "enhancements": []
                }

    except Exception as e:
        # Handle any errors
        return {
            "enhanced_text": text,
            "errors_found": [{"type": "system", "original": "", "corrected": "", "explanation": f"Error during enhancement: {str(e)}"}],
            "enhancements": []
        }
