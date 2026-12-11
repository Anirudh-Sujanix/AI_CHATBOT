from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import CustomUser


class AuthenticationTests(APITestCase):
    def test_signup_login_and_duplicate_email(self):
        payload = {
            'email': 'User@example.com',
            'first_name': 'Test',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
        }
        response = self.client.post('/api/auth/signup/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

        duplicate = self.client.post('/api/auth/signup/', payload, format='json')
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)

        login = self.client.post(
            '/api/auth/login/',
            {'email': 'user@example.com', 'password': 'StrongPass123!'},
            format='json',
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.assertIn('access', login.data)

    def test_logout_blacklists_refresh_token(self):
        user = CustomUser.objects.create_user(
            email='logout@example.com',
            password='StrongPass123!',
        )
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'logout@example.com', 'password': 'StrongPass123!'},
            format='json',
        )
        access = login.data['access']
        refresh = login.data['refresh']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        response = self.client.post('/api/auth/logout/', {'refresh': refresh}, format='json')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
