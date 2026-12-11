from django.urls import path

from .views import ChatDetailView, ChatListCreateView, MessageCreateView, MessageListView

urlpatterns = [
    path('chats/', ChatListCreateView.as_view(), name='chat-list-create'),
    path('chats/<int:chat_id>/', ChatDetailView.as_view(), name='chat-detail'),
    path('chats/<int:chat_id>/messages/', MessageCreateView.as_view(), name='message-create'),
]
