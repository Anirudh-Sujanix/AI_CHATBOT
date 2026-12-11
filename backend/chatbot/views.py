from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Chat, Message
from .serializers import ChatDetailSerializer, ChatSerializer, MessageSerializer
from .services import OllamaError, generate_chat_response


def owned_chat(request, chat_id):
    return get_object_or_404(Chat, id=chat_id, user=request.user)


class ChatListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        chats = Chat.objects.filter(user=request.user).prefetch_related('messages')
        return Response(ChatSerializer(chats, many=True).data)

    def post(self, request):
        title = str(request.data.get('title', '')).strip()
        chat = Chat.objects.create(
            user=request.user,
            title=(title[:100] if title else 'New conversation'),
        )
        return Response(ChatSerializer(chat).data, status=status.HTTP_201_CREATED)


class ChatDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, chat_id):
        chat = owned_chat(request, chat_id)
        return Response(ChatDetailSerializer(chat).data)

    def delete(self, request, chat_id):
        chat = owned_chat(request, chat_id)
        chat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MessageListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, chat_id):
        chat = owned_chat(request, chat_id)
        messages = chat.messages.all()
        return Response(MessageSerializer(messages, many=True).data)


class MessageCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, chat_id):
        chat = owned_chat(request, chat_id)
        messages = chat.messages.all()
        return Response(MessageSerializer(messages, many=True).data)

    def post(self, request, chat_id):
        chat = owned_chat(request, chat_id)
        content = str(request.data.get('content', '')).strip()
        if not content:
            return Response({'content': 'Message cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(content) > 10000:
            return Response({'content': 'Message cannot exceed 10000 characters.'}, status=status.HTTP_400_BAD_REQUEST)

        if chat.title == 'New conversation':
            chat.title = content[:100]

        with transaction.atomic():
            user_message = Message.objects.create(chat=chat, role=Message.Role.USER, content=content)
            chat.save(update_fields=['title', 'updated_at'])

        recent_messages = list(
            chat.messages.order_by('-created_at', '-id')[:30]
        )
        recent_messages.reverse()
        context = [
            {'role': message.role, 'content': message.content}
            for message in recent_messages
        ]

        try:
            assistant_content = generate_chat_response(context)
        except OllamaError as exc:
            return Response(
                {
                    'detail': str(exc),
                    'user_message': MessageSerializer(user_message).data,
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        assistant_message = Message.objects.create(
            chat=chat,
            role=Message.Role.ASSISTANT,
            content=assistant_content,
        )
        chat.save(update_fields=['updated_at'])
        return Response(
            {
                'user_message': MessageSerializer(user_message).data,
                'assistant_message': MessageSerializer(assistant_message).data,
                'chat': ChatSerializer(chat).data,
            },
            status=status.HTTP_201_CREATED,
        )
