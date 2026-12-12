# CyberShield – Frontend API Integration Guide

## 1. Project Information

**Project:** CyberShield  
**Frontend:** React + Vite  
**Backend:** Node.js + Express.js  
**Database:** MongoDB Atlas

**Backend Base URL:**

`http://localhost:5000`

Make sure the backend server is running before connecting the frontend.

## 2. API Endpoints

| Feature | Method | Endpoint |
|---|---|---|
| Register | POST | `/api/auth/register` |
| Login | POST | `/api/auth/login` |
| Forgot Password | POST | `/api/auth/forgot-password` |
| Reset Password | POST | `/api/auth/reset-password/:token` |
| User Profile | GET | `/api/users/profile` |
| Setup 2FA | POST | `/api/2fa/setup` |
| Verify 2FA | POST | `/api/2fa/verify` |
| Disable 2FA | POST | `/api/2fa/disable` |
| Get All Users | GET | `/api/admin/users` |
| Update User Role | PATCH | `/api/admin/users/:id/role` |
| Update User Status | PATCH | `/api/admin/users/:id/status` |
| Delete User | DELETE | `/api/admin/users/:id` |

## 3. Axios Configuration

Create `src/api/axios.js`:

```javascript
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
```

## 4. Register Example

```javascript
import api from "./api/axios";

const registerUser = async (formData) => {
  const response = await api.post(
    "/auth/register",
    formData
  );

  return response.data;
};
```

Request body:

```javascript
{
  name: "Test User",
  username: "testuser123",
  email: "test@gmail.com",
  password: "Test12345"
}
```

## 5. Login Example

```javascript
const loginUser = async (formData) => {
  const response = await api.post(
    "/auth/login",
    formData
  );

  localStorage.setItem("token", response.data.token);

  return response.data;
};
```

After successful login, save the token and use it for protected APIs.

**Important:** If 2FA is enabled, login must include the six-digit OTP in the `token` field. The frontend should handle the 2FA step.

## 6. Protected API Example

```javascript
const getProfile = async () => {
  const response = await api.get("/users/profile");

  return response.data;
};
```

The Axios interceptor automatically attaches the JWT token.

## 7. Forgot Password

```javascript
const forgotPassword = async (email) => {
  const response = await api.post(
    "/auth/forgot-password",
    { email }
  );

  return response.data;
};
```

## 8. Reset Password

```javascript
const resetPassword = async (token, password) => {
  const response = await api.post(
    `/auth/reset-password/${token}`,
    { password }
  );

  return response.data;
};
```

## 9. 2FA Integration

Setup:

```javascript
const setup2FA = async () => {
  const response = await api.post("/2fa/setup");

  return response.data;
};
```

Verify:

```javascript
const verify2FA = async (otp) => {
  const response = await api.post("/2fa/verify", {
    token: otp,
  });

  return response.data;
};
```

Disable:

```javascript
const disable2FA = async (password, otp) => {
  const response = await api.post("/2fa/disable", {
    password,
    token: otp,
  });

  return response.data;
};
```

The setup response contains a QR code. Display it in the frontend so the user can scan it using an Authenticator app.

## 10. Admin API Examples

Get users:

```javascript
const getUsers = async (page = 1, limit = 10, search = "") => {
  const response = await api.get("/admin/users", {
    params: { page, limit, search },
  });

  return response.data;
};
```

Update role:

```javascript
const updateRole = async (id, role) => {
  const response = await api.patch(
    `/admin/users/${id}/role`,
    { role }
  );

  return response.data;
};
```

Update status:

```javascript
const updateStatus = async (id, isActive) => {
  const response = await api.patch(
    `/admin/users/${id}/status`,
    { isActive }
  );

  return response.data;
};
```

Delete user:

```javascript
const deleteUser = async (id) => {
  const response = await api.delete(`/admin/users/${id}`);

  return response.data;
};
```

## 11. Important Integration Notes

1. Use the Axios instance from `src/api/axios.js` for all backend requests.
2. Save the JWT after successful login.
3. Remove the JWT on logout:

```javascript
localStorage.removeItem("token");
```

4. If API returns `401`, handle the authentication failure and redirect to login when appropriate.
5. If API returns `403`, show an access denied message.
6. If API returns `400`, display the validation error.
7. If API returns `429`, tell the user to wait before retrying.
8. Admin pages should only be accessible to users with the `admin` role.
9. Do not hardcode user IDs or JWT tokens.
10. Keep frontend and backend running simultaneously.

**Backend API calls are ready for frontend integration.**
