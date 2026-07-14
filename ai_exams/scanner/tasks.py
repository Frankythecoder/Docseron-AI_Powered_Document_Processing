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
AWS_REGION = os.getenv('AWS_REGION')
AWS_S3_BUCKET = os.getenv('AWS_S3_BUCKET')

# Lazily initialize AWS clients so that importing this module doesn't crash
# (important when you only need OpenAI endpoints).

def _get_textract_client():
    if not AWS_REGION:
        raise ValueError("AWS_REGION is not set")
    return boto3.client(
        'textract',
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION,
    )


def _get_s3_client():
    if not AWS_REGION:
        raise ValueError("AWS_REGION is not set")
    return boto3.client(
        's3',
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        region_name=AWS_REGION,
    )


def upload_file_to_s3(file):
    if not AWS_S3_BUCKET:
        raise ValueError("AWS_S3_BUCKET is not set")

    s3_client = _get_s3_client()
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
    textract_client = _get_textract_client()
    with image.open('rb') as document:
        response = textract_client.detect_document_text(Document={'Bytes': document.read()})
    
    extracted_text = ''
    for item in response['Blocks']:
        if item['BlockType'] == 'LINE':
            extracted_text += item['Text'] + '\n'
    
    return extracted_text

def extract_text_from_pdf(pdf):
    textract_client = _get_textract_client()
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
            text_a = analysis.original_text
            text_b = analysis.correct_text

            prompt = f"""
            Please compare the following two text paragraphs and determine which one is better.

            Evaluate them based on:

            1. Grammar and spelling accuracy
            2. Clarity and coherence
            3. Professional tone and style
            4. Structure and organization
            5. Overall effectiveness in conveying the intended message

            Provide a detailed explanation of your comparison and clearly state which text you prefer and why. Ensure the explanation covers how each text performs on the evaluation criteria and why one is superior.

            Provide an enhanced version of the preferred text if applicable. If the two texts are very similar (with mostly minor differences in wording, grammar, or style), list all specific differences between them, including word changes, additions, deletions, spelling corrections, and any other modifications. If the texts are substantially different in content or structure, focus on the overall comparison without listing individual changes.

            Return your response in JSON format with the following structure:
            {{
                "preferred_text": "text_a" or "text_b" (whichever is better),
                "comparison_explanation": "detailed explanation of the comparison and why one is preferred over the other",
                "analyzed_text": "the better text, optionally with any minor improvements for clarity or grammar"
            }}

            Text A:
            {text_a}

            Text B:
            {text_b}
            """
        else:
            # Fallback to original analysis if no correct text
            prompt = f"""
            Please analyze the following text and provide a corrected version. Return your response in JSON format with the following structure:
            {{
                "analyzed_text": "corrected version of the text"
            }}

            Text to analyze:
            {analysis.original_text}
            """

        # Make API call to OpenAI
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a professional text editor and proofreader. Analyze text for errors and suggest improvements. Always respond with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.0,
            max_tokens=4000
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
            analysis.analyzed_text = result.get('analyzed_text', '')
            analysis.errors_found = []
            analysis.enhancements = []
            analysis.comparison_explanation = result.get('comparison_explanation', '')

            # Map preferred_text back to 'original' or 'correct'
            preferred = result.get('preferred_text', None)
            if preferred == 'text_a':
                analysis.preferred_text = 'original'
            elif preferred == 'text_b':
                analysis.preferred_text = 'correct'
            else:
                analysis.preferred_text = preferred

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

                analysis.errors_found = []
                analysis.enhancements = []
                analysis.save()
                return analysis_id
            except:
                # Final fallback
                analysis.analyzed_text = analysis.original_text
                analysis.errors_found = []
                analysis.enhancements = []
                analysis.save()
                return analysis_id

    except Exception as e:
        # Handle any errors
        try:
            from scanner import models
            analysis = models.TextAnalysis.objects.get(id=analysis_id)
            analysis.errors_found = []
            analysis.enhancements = []
            analysis.save()
        except:
            pass
        raise e


@celery.shared_task
def evaluate_texts_with_openai(evaluation_id):
    """
    Evaluate two texts using OpenAI to find differences, changes, and spelling errors
    """
    try:
        from scanner import models
        evaluation = models.DocumentEvaluation.objects.get(id=evaluation_id)

        # Get OpenAI API key from settings or environment
        api_key = getattr(settings, 'OPENAI_API_KEY', None) or os.getenv('OPENAI_API_KEY')

        if not api_key:
            raise ValueError("OpenAI API key not found in settings or environment variables")

        # Initialize OpenAI client
        client = OpenAI(api_key=api_key)

        # Get total marks for this evaluation
        total_marks = evaluation.total_marks

        # Create the prompt for text evaluation and comparison
        prompt = f"""
        Text A is the submitted text, and Text B is the correct reference text. Evaluate Text A by comparing it to Text B, identifying all differences, errors in Text A relative to Text B, and suggest improvements to make Text A match Text B better.

        Evaluate Text A based on:

        1. Grammar and spelling accuracy compared to Text B
        2. Clarity and coherence relative to Text B
        3. Professional tone and style alignment with Text B
        4. Structure and organization similarity to Text B
        5. Overall effectiveness in conveying the intended message as in Text B

        Identify specific issues in Text A and how they differ from Text B. Provide suggestions for corrections and improvements to align Text A with Text B.

        Additionally, provide a final evaluation score for Text A out of {total_marks} marks, where Text B represents the perfect answer ({total_marks}/{total_marks}). Consider the severity and number of differences, errors, and how well Text A conveys the same meaning as Text B when assigning the marks.

        Return your response in JSON format with the following structure:
        {{
            "evaluation_summary": "detailed analysis of how Text A differs from Text B and suggestions for improvement",
            "differences_found": [
                {{
                    "type": "word_change/error_correction/addition/deletion/grammar/spelling/structure",
                    "text_a_segment": "segment from text_a",
                    "text_b_segment": "corresponding segment from text_b",
                    "explanation": "what the difference is and how to correct Text A to match Text B"
                }}
            ],
            "marks_obtained": <numeric value out of {total_marks}>
        }}

        Text A (submitted text):
        {evaluation.text_a}

        Text B (correct reference text):
        {evaluation.text_b}
        """

        # Make API call to OpenAI
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a professional text evaluator and editor. Compare texts, find differences, and provide detailed analysis. Always respond with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.0,
            max_tokens=4000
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

            # Update the evaluation object
            evaluation.differences_found = result.get('differences_found', [])
            evaluation.evaluation_summary = result.get('evaluation_summary', '')
            evaluation.preferred_text = 'text_b'  # Text B is the correct reference
            evaluation.marks_obtained = result.get('marks_obtained', None)

            evaluation.save()
            return evaluation_id

        except json.JSONDecodeError:
            # If JSON parsing fails, try to extract basic info
            try:
                evaluation.evaluation_summary = "Could not parse AI response as JSON, but evaluation was attempted."
                evaluation.differences_found = [{"type": "system", "text_a_segment": "", "text_b_segment": "", "explanation": "Could not parse OpenAI response as JSON"}]
                evaluation.save()
                return evaluation_id
            except:
                pass
        raise Exception("Failed to parse OpenAI response")

    except Exception as e:
        # Handle any errors
        try:
            from scanner import models
            evaluation = models.DocumentEvaluation.objects.get(id=evaluation_id)
            evaluation.differences_found = [{"type": "system", "text_a_segment": "", "text_b_segment": "", "explanation": f"Error during evaluation: {str(e)}"}]
            evaluation.save()
        except:
            pass
        raise e


@celery.shared_task
def enhance_text_with_openai(enhancement_id):
    """
    Enhance text using OpenAI to make it more professional and grammatically correct
    """
    try:
        from scanner import models
        enhancement = models.TextEnhancement.objects.get(id=enhancement_id)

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
        {enhancement.original_text}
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

            # Update the enhancement object
            enhancement.enhanced_text = result.get('enhanced_text', '')
            enhancement.errors_found = result.get('errors_found', [])
            enhancement.enhancements = result.get('enhancements', [])
            enhancement.save()

            return enhancement.id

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
                    enhanced_text = enhancement.original_text

                enhancement.enhanced_text = enhanced_text
                enhancement.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response as JSON, but extracted enhanced text"}]
                enhancement.enhancements = []
                enhancement.save()
                return enhancement_id
            except:
                # Final fallback
                enhancement.enhanced_text = enhancement.original_text
                enhancement.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": "Could not parse OpenAI response"}]
                enhancement.enhancements = []
                enhancement.save()
                return enhancement_id

    except Exception as e:
        # Handle any errors
        try:
            from scanner import models
            enhancement = models.TextEnhancement.objects.get(id=enhancement_id)
            enhancement.errors_found = [{"type": "system", "original": "", "corrected": "", "explanation": f"Error during enhancement: {str(e)}"}]
            enhancement.enhancements = []
            enhancement.save()
        except:
            pass
        raise e
