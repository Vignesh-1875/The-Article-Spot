# MongoDB Setup

This project uses MongoDB through Mongoose.

## 1. Create a database

You can use:

- MongoDB Atlas, or
- A local MongoDB server.

Create a database and use its connection string in `backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/placement-project
```

For MongoDB Atlas, use the connection string provided by Atlas, including the database name and credentials.

## 2. Configure the backend

From the project root, create or update `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/placement-project
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1d
```

Do not commit the real MongoDB credentials or `JWT_SECRET`.

## 3. Start MongoDB and the backend

```powershell
cd backend
npm install
npm run dev
```

The backend creates the Mongoose collections automatically when the application first reads or writes data.

## Collections

Mongoose creates collections when the application first writes to them. On startup, the backend also seeds the technology categories if they do not already exist.

| Model | MongoDB collection | Purpose |
|---|---|---|
| `User` | `users` | Reader, author, and administrator accounts and preferences |
| `Article` | `articles` | Drafts, scheduled articles, and published content |
| `Category` | `categories` | Available article topics |
| `Comment` | `comments` | Reader comments on published articles |
| `Bookmark` | `bookmarks` | Saved articles and user-created collections |
| `ReadingHistory` | `readinghistories` | Read progress and last-read dates |
| `Notification` | `notifications` | Account, article, and comment updates |
| `UserInterest` | `userinterests` | Categories selected for recommendations |

## ER diagram

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        string username UK
        string bio
        object preferences
        date createdAt
    }

    ARTICLE {
        ObjectId _id PK
        string title
        string slug UK
        string content
        ObjectId author FK
        string category
        string status
        ObjectId reviewedBy FK
        date publishAt
        date publishedAt
    }

    CATEGORY {
        ObjectId _id PK
        string name
        string slug UK
    }

    COMMENT {
        ObjectId _id PK
        ObjectId article FK
        ObjectId author FK
        string content
        string status
    }

    BOOKMARK {
        ObjectId _id PK
        ObjectId user FK
        ObjectId article FK
        string collection
    }

    READING_HISTORY {
        ObjectId _id PK
        ObjectId user FK
        ObjectId article FK
        number progress
        date lastReadAt
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId user FK
        string type
        string title
        date readAt
    }

    USER_INTEREST {
        ObjectId _id PK
        ObjectId user FK
        string category
    }

    USER ||--o{ ARTICLE : authors
    USER o|--o{ ARTICLE : reviews
    CATEGORY ||--o{ ARTICLE : categorizes
    USER ||--o{ COMMENT : writes
    ARTICLE ||--o{ COMMENT : has
    USER ||--o{ BOOKMARK : saves
    ARTICLE ||--o{ BOOKMARK : is_saved_as
    USER ||--o{ READING_HISTORY : tracks
    ARTICLE ||--o{ READING_HISTORY : is_read_in
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ USER_INTEREST : selects
    CATEGORY ||--o{ USER_INTEREST : is_selected
```

`Article.author`, `Article.reviewedBy`, `Comment.author`, `Comment.article`, `Bookmark.user`, `Bookmark.article`, `ReadingHistory.user`, `ReadingHistory.article`, and `Notification.user` are Mongoose references. `Article.category` and `UserInterest.category` store a category slug string rather than a MongoDB ObjectId.

## Roles and article statuses

New users default to `READER`. Public registration allows `READER` and `AUTHOR`; only an administrator can grant the `ADMIN` role. Existing `CONTRIBUTOR` accounts are supported as legacy author accounts.

Article statuses are `DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, and `SCHEDULED`. Scheduled articles are published by the backend when their `publishAt` time is reached.

## MongoDB Compass

1. Open MongoDB Compass.
2. Connect using the same URI as `MONGO_URI`.
3. Open the project database.
4. Use the `users` collection to promote a contributor:
   - Find the user by email.
   - Change `role` from `CONTRIBUTOR` to `ADMIN`.
   - Save the document.
5. Log in again so the updated role is reflected in the account.

Do not manually change or expose the stored password hash.
