from unittest.mock import patch

from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import CustomUser
from .models import Chat


class ChatOwnershipTests(APITestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(
            email='owner@example.com',
            password='StrongPass123!',
        )
        self.other = CustomUser.objects.create_user(
            email='other@example.com',
            password='StrongPass123!',
        )
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'owner@example.com', 'password': 'StrongPass123!'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {login.data["access"]}')

    def test_user_can_only_list_and_delete_owned_chats(self):
        owned = Chat.objects.create(user=self.user, title='Owned')
        Chat.objects.create(user=self.other, title='Other')

        listing = self.client.get('/api/chats/')
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(len(listing.data), 1)
        self.assertEqual(listing.data[0]['id'], owned.id)

        foreign = self.client.get(f'/api/chats/{Chat.objects.get(title="Other").id}/')
        self.assertEqual(foreign.status_code, status.HTTP_404_NOT_FOUND)

        deleted = self.client.delete(f'/api/chats/{owned.id}/')
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)

    @patch('chatbot.views.generate_chat_response', return_value='A local response')
    def test_message_creates_user_and_assistant_messages(self, mocked_generate):
        chat = Chat.objects.create(user=self.user, title='New conversation')
        response = self.client.post(
            f'/api/chats/{chat.id}/messages/',
            {'content': 'Hello from the first message'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(chat.messages.count(), 2)
        self.assertEqual(chat.messages.get(role='user').content, 'Hello from the first message')
        self.assertEqual(chat.messages.get(role='assistant').content, 'A local response')
        mocked_generate.assert_called_once()
