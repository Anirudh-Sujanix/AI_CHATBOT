from django.conf import settings
from ollama import Client


class OllamaError(Exception):
    pass


def generate_chat_response(messages):
    try:
        client = Client(host=settings.OLLAMA_HOST, timeout=settings.OLLAMA_TIMEOUT_SECONDS)
        response = client.chat(
            model=settings.OLLAMA_MODEL,
            messages=[
                {'role': message['role'], 'content': message['content']}
                for message in messages
            ],
            stream=False,
        )
        content = response.get('message', {}).get('content') if isinstance(response, dict) else getattr(response.message, 'content', '')
        if not content:
            raise OllamaError('The local AI model returned an empty response.')
        return content.strip()
    except OllamaError:
        raise
    except Exception as exc:
        message = str(exc).lower()
        if 'connection' in message or 'refused' in message:
            raise OllamaError('Cannot connect to Ollama. Start Ollama and try again.')
        if 'not found' in message or 'model' in message and 'no such' in message:
            raise OllamaError(f'The Ollama model "{settings.OLLAMA_MODEL}" is not installed.')
        if 'timed out' in message or 'timeout' in message:
            raise OllamaError('Ollama took too long to respond. Please try again.')
        raise OllamaError('Ollama could not generate a response.')
