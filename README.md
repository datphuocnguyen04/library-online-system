# 📚 Library Online System

**Language / Ngôn ngữ:** [English](#english) · [Tiếng Việt](#tiếng-việt)

---

<a id="english"></a>

## What is this?

Library Online System is a website for running a school library online.

- **Students** can look for books, borrow them, renew them, reserve books that are already taken, and see their borrowing history.
- **Admins** (library staff) can add books, create student accounts, handle loans and returns, and answer student reports.

It is built with Next.js (a website framework), and it stores its data in a PostgreSQL database.

## Features

**For students**
- Search the book catalog, even without typing Vietnamese accents
- Ask questions in the AI chat assistant
- Search for a book by uploading a photo of its cover
- See book recommendations made for you
- Borrow, renew (once per book) and reserve books
- See your bookshelf, history and notifications
- Report a problem with a loan
- Change your profile and password, or reset a forgotten password with an email code

**For admins**
- Dashboard with library statistics
- Add, edit and remove books
- Create and manage user accounts
- Manage loans, returns and reservations
- Reply to student reports
- Library settings: library name, fine per day, longest loan time, maintenance mode

## What you need before you start

| Thing | Why | Where to get it |
|---|---|---|
| **Node.js 20 or newer** | Runs the website | [nodejs.org](https://nodejs.org) |
| **A PostgreSQL database** | Stores books, users and loans | On your computer ([postgresql.org](https://www.postgresql.org/download/)) or free online ([Neon](https://neon.tech), [Supabase](https://supabase.com)) |
| **An email account to send from** | Sends password-reset codes | [Mailtrap](https://mailtrap.io) or a Gmail "App Password" |
| **A Gemini API key** *(optional)* | Turns on the AI features | [Google AI Studio](https://aistudio.google.com/app/apikey) |

## Set it up on your computer

### 1. Download the code

```bash
git clone https://github.com/datphuocnguyen04/library-online-system.git
cd library-online-system
```

### 2. Install the packages

```bash
npm install
```

### 3. Create the database

Make an **empty** PostgreSQL database, then load `schema.sql` into it. This file creates all the tables and one starter admin account.

- **Using the command line:**
  ```bash
  psql "postgresql://USER:PASSWORD@localhost:5432/library_db" -f schema.sql
  ```
- **Using Neon or Supabase:** open the **SQL Editor**, paste in everything from `schema.sql`, and click **Run**.

### 4. Add your settings

Create a file called **`.env.local`** in the project folder and fill it in like this:

```env
# Database
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/library_db

# Email: option A, Mailtrap (recommended)
MAILTRAP_TOKEN=your-mailtrap-token
MAILTRAP_SANDBOX_ID=
MAIL_FROM_EMAIL=no-reply@yourdomain.com
MAIL_FROM_NAME=Library Online System

# Email: option B, Gmail (only used when MAILTRAP_TOKEN is empty)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=you@gmail.com
EMAIL_PASS=your-gmail-app-password

# Messages from the Support page go to this inbox
ADMIN_EMAIL=admin@yourdomain.com

# Security: type any long random text
OTP_SECRET=change-me-to-a-long-random-text
CRON_SECRET=change-me-to-another-random-text

# Website address
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# AI features (optional)
GEMINI_API_KEY=your-gemini-key
```

What each setting means:

| Setting | Needed? | What it is |
|---|---|---|
| `DATABASE_URL` | ✅ Yes | The address of your database. Online databases (Neon, Supabase) usually need `?sslmode=require` at the end. |
| `MAILTRAP_TOKEN` | For email | Your Mailtrap API token. |
| `MAILTRAP_SANDBOX_ID` | No | Fill this in **only while testing**: emails are caught in Mailtrap instead of being sent. Leave it empty for real use. |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME` | For email | Who the emails come from. With Mailtrap, the address must be on a domain you verified. |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` | Only without Mailtrap | Gmail or other email login. For Gmail, use an **App Password**, not your normal password. |
| `ADMIN_EMAIL` | Yes | Inbox that receives messages from the Support page. |
| `OTP_SECRET` | ✅ Yes | Secret text that protects password resets. |
| `CRON_SECRET` | Recommended | Secret text that protects the automatic background tasks. |
| `NEXT_PUBLIC_BASE_URL` | Yes | The website's address (`http://localhost:3000` on your computer). |
| `GEMINI_API_KEY` | No | Turns on the AI chat, photo search and recommendations. |
| `DEMO_MODE` | No | Set to `true` to show **Try the demo** buttons on the login page (see below). |

> ⚠️ **Never upload `.env.local` to GitHub.** It holds your passwords and keys. The project's `.gitignore` already keeps it out.

### 5. Start the website

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 6. Log in for the first time

Use the starter admin account:

- **Email:** `admin@library.local`
- **Password:** `Admin@123`

> 🔒 **Change this password right away** in the admin settings, especially before you put the site online.

## How to use it

### As an admin
1. Log in. You land on the **Admin Dashboard**.
2. Open **Manage Books** to add your library's books (title, author, category, cover, number of copies).
3. Open **Manage Users** to create student accounts. There is no public sign-up page, so admins create every account.
4. Use **Circulation (Loans)** to see who has which book and to mark books as returned.
5. Check **Issue Reports** to answer problems students send in.
6. In **Settings**, change the library name, fine per day and longest loan time.

### As a student
1. Log in with the account the admin gave you.
2. Open **Library Catalog**, choose a book and click **View Details & Borrow**.
3. If every copy is taken, click **Reserve** to join the waiting line. You'll get a notification when it's your turn.
4. See your books in **My Bookshelf**. Each book can be **renewed** once, unless someone else has reserved it.
5. Forgot your password? Click **Forgot Password?** on the login page. You'll get a code by email to set a new one.

### Public demo (for visitors without an account)
Set `DEMO_MODE=true` and the login page shows **Student demo** and **Admin demo** buttons. Visitors sign in with one click, no password needed. The demo accounts (`demo.student@example.com`, `demo.admin@example.com`) are created automatically the first time.
- **Student demo:** borrowing, renewing, reserving, reports and the AI assistant all work. Profile and password changes are turned off. Everything the demo student did is cleared, and borrowed copies go back on the shelf, each time someone starts the demo.
- **Admin demo:** every admin screen can be viewed, but nothing can be changed. Other users' emails are shown masked (`a***@gmail.com`).
- Remove `DEMO_MODE` (or set it to anything else) to turn the demo off. Demo sessions stop working at once.

## Put it online (Vercel)

1. Push the code to GitHub. This repo is already there.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. In **Settings → Environment Variables**, add every setting from your `.env.local`.
   - Use an **online** database (Neon or Supabase), because Vercel can't reach a database on your own computer.
   - Set `NEXT_PUBLIC_BASE_URL` to your Vercel address, for example `https://your-app.vercel.app`.
   - Leave `MAILTRAP_SANDBOX_ID` empty so real emails are sent.
4. Click **Deploy**.

**Background tasks (optional):** two links handle automatic jobs. Call them on a schedule with any cron service, such as [cron-job.org](https://cron-job.org), using a **POST** request:
- `https://your-app.vercel.app/api/cron/expire-priority?secret=YOUR_CRON_SECRET` passes a reserved book to the next person in line when someone's turn runs out.
- `https://your-app.vercel.app/api/scheduled/due-date-check` sends reminders about due dates.

## Common problems

| Problem | What to check |
|---|---|
| "Lỗi hệ thống" / can't log in at all | Is `DATABASE_URL` correct? Is the database running? Online databases need `?sslmode=require`. |
| Book search fails | `schema.sql` turns on two database add-ons (`pg_trgm`, `unaccent`) that search needs. Make sure that part ran without errors. |
| Password-reset email never arrives | Is `MAILTRAP_SANDBOX_ID` filled in? If so, emails go to the Mailtrap sandbox. Empty it for real delivery. |
| AI chat doesn't answer | Add `GEMINI_API_KEY` and restart the site. |
| Changed `.env.local` but nothing happened | Stop the site (Ctrl + C) and run `npm run dev` again. |
| Sent back to the login page | Your login has expired, or you tried to open an admin page with a student account. |

## Project folders

```
app/            Pages of the website (login, student, admin, support...)
app/api/        Server code behind every button (borrow, renew, login...)
components/     Building blocks of the pages (admin tabs, student tabs)
lib/            Shared helpers: database connection, email sender, tokens
database/migrations/  Small database updates, run by hand on your PostgreSQL
                (not Amplify migrations: Amplify reads the top-level migrations/ folder)
schema.sql      Creates the database tables + starter admin account
middleware.ts   Keeps students out of admin pages and guests out of both
```

---

<a id="tiếng-việt"></a>

## Tiếng Việt

### Đây là gì?

Library Online System là một trang web để quản lý thư viện trường học trực tuyến.

- **Sinh viên** có thể tìm sách, mượn sách, gia hạn, đặt trước sách đang có người mượn và xem lịch sử mượn.
- **Quản trị viên** (thủ thư) có thể thêm sách, tạo tài khoản sinh viên, xử lý mượn/trả và trả lời báo cáo của sinh viên.

Trang web được làm bằng Next.js và lưu dữ liệu trong cơ sở dữ liệu PostgreSQL.

### Tính năng

**Dành cho sinh viên**
- Tìm sách trong thư viện, gõ không dấu vẫn tìm được
- Hỏi đáp với trợ lý AI
- Tìm sách bằng cách tải lên ảnh bìa sách
- Nhận gợi ý sách phù hợp với bạn
- Mượn, gia hạn (mỗi cuốn 1 lần) và đặt trước sách
- Xem kệ sách, lịch sử và thông báo
- Báo cáo sự cố với lượt mượn
- Đổi thông tin cá nhân, mật khẩu, hoặc lấy lại mật khẩu bằng mã gửi qua email

**Dành cho quản trị viên**
- Bảng thống kê thư viện
- Thêm, sửa, xóa sách
- Tạo và quản lý tài khoản người dùng
- Quản lý mượn, trả và đặt trước
- Trả lời báo cáo của sinh viên
- Cài đặt thư viện: tên thư viện, tiền phạt mỗi ngày, số ngày mượn tối đa, chế độ bảo trì

### Cần chuẩn bị gì?

| Thứ cần có | Để làm gì | Lấy ở đâu |
|---|---|---|
| **Node.js 20 trở lên** | Chạy trang web | [nodejs.org](https://nodejs.org) |
| **Cơ sở dữ liệu PostgreSQL** | Lưu sách, người dùng, lượt mượn | Cài trên máy ([postgresql.org](https://www.postgresql.org/download/)) hoặc dùng miễn phí online ([Neon](https://neon.tech), [Supabase](https://supabase.com)) |
| **Tài khoản email để gửi thư** | Gửi mã đặt lại mật khẩu | [Mailtrap](https://mailtrap.io) hoặc "Mật khẩu ứng dụng" của Gmail |
| **Gemini API key** *(không bắt buộc)* | Bật các tính năng AI | [Google AI Studio](https://aistudio.google.com/app/apikey) |

### Cài đặt trên máy của bạn

**1. Tải mã nguồn về**

```bash
git clone https://github.com/datphuocnguyen04/library-online-system.git
cd library-online-system
```

**2. Cài các gói cần thiết**

```bash
npm install
```

**3. Tạo cơ sở dữ liệu**

Tạo một cơ sở dữ liệu PostgreSQL **trống**, rồi chạy file `schema.sql`. File này tạo tất cả các bảng và một tài khoản admin để bắt đầu.

- **Dùng dòng lệnh:**
  ```bash
  psql "postgresql://USER:PASSWORD@localhost:5432/library_db" -f schema.sql
  ```
- **Dùng Neon hoặc Supabase:** mở **SQL Editor**, dán toàn bộ nội dung `schema.sql` vào rồi bấm **Run**.

**4. Điền cấu hình**

Tạo file **`.env.local`** trong thư mục dự án. Nội dung giống ví dụ ở [phần tiếng Anh, bước 4](#4-add-your-settings). Ý nghĩa từng dòng:

| Cấu hình | Bắt buộc? | Ý nghĩa |
|---|---|---|
| `DATABASE_URL` | ✅ Có | Địa chỉ cơ sở dữ liệu. Database online (Neon, Supabase) thường cần thêm `?sslmode=require` ở cuối. |
| `MAILTRAP_TOKEN` | Để gửi email | Token API của Mailtrap. |
| `MAILTRAP_SANDBOX_ID` | Không | **Chỉ điền khi thử nghiệm**: email bị giữ lại trong Mailtrap, không gửi thật. Để trống khi dùng thật. |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME` | Để gửi email | Email và tên người gửi. Với Mailtrap, địa chỉ phải thuộc domain bạn đã xác minh. |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` | Chỉ khi không dùng Mailtrap | Thông tin đăng nhập Gmail hoặc email khác. Với Gmail, dùng **Mật khẩu ứng dụng**, không dùng mật khẩu thường. |
| `ADMIN_EMAIL` | Có | Hộp thư nhận tin nhắn từ trang Hỗ trợ. |
| `OTP_SECRET` | ✅ Có | Chuỗi bí mật bảo vệ việc đặt lại mật khẩu. |
| `CRON_SECRET` | Nên có | Chuỗi bí mật bảo vệ các tác vụ chạy tự động. |
| `NEXT_PUBLIC_BASE_URL` | Có | Địa chỉ trang web (`http://localhost:3000` khi chạy trên máy). |
| `GEMINI_API_KEY` | Không | Bật chat AI, tìm sách bằng ảnh và gợi ý sách. |
| `DEMO_MODE` | Không | Đặt `true` để hiện nút **Try the demo** ở trang đăng nhập (xem bên dưới). |

> ⚠️ **Không bao giờ đưa file `.env.local` lên GitHub.** File này chứa mật khẩu và khóa bí mật. File `.gitignore` của dự án đã chặn sẵn.

**5. Chạy trang web**

```bash
npm run dev
```

Mở **http://localhost:3000** trên trình duyệt.

**6. Đăng nhập lần đầu**

Dùng tài khoản admin có sẵn:

- **Email:** `admin@library.local`
- **Mật khẩu:** `Admin@123`

> 🔒 **Hãy đổi mật khẩu này ngay** trong phần cài đặt admin, nhất là trước khi đưa trang web lên mạng.

### Cách sử dụng

**Với quản trị viên**
1. Đăng nhập. Bạn sẽ vào **Trang quản trị**.
2. Vào **Manage Books** để thêm sách (tên, tác giả, thể loại, ảnh bìa, số bản).
3. Vào **Manage Users** để tạo tài khoản sinh viên. Trang web không cho tự đăng ký, nên admin tạo tất cả tài khoản.
4. Dùng **Circulation (Loans)** để xem ai đang mượn sách nào và xác nhận trả sách.
5. Xem **Issue Reports** để trả lời các sự cố sinh viên gửi lên.
6. Trong **Settings**, đổi tên thư viện, tiền phạt mỗi ngày và số ngày mượn tối đa.

**Với sinh viên**
1. Đăng nhập bằng tài khoản admin đã cấp.
2. Vào **Library Catalog**, chọn sách và bấm **View Details & Borrow** để mượn.
3. Nếu sách đã hết, bấm **Reserve** để xếp hàng chờ. Bạn sẽ nhận thông báo khi đến lượt.
4. Xem sách đang mượn trong **My Bookshelf**. Mỗi cuốn được **gia hạn** 1 lần, trừ khi có người khác đã đặt trước.
5. Quên mật khẩu? Bấm **Forgot Password?** ở trang đăng nhập để nhận mã qua email và đặt mật khẩu mới.

**Bản demo công khai (cho khách không có tài khoản)**
Đặt `DEMO_MODE=true` thì trang đăng nhập hiện nút **Student demo** và **Admin demo**. Khách bấm một lần là vào, không cần mật khẩu. Tài khoản demo (`demo.student@example.com`, `demo.admin@example.com`) được tạo tự động ở lần đầu.
- **Demo sinh viên:** mượn, gia hạn, đặt trước, báo cáo và trợ lý AI đều dùng được. Không đổi được hồ sơ hay mật khẩu. Mỗi lần có người bắt đầu demo, mọi thao tác của tài khoản demo được xóa và sách đang mượn được trả lại kho.
- **Demo admin:** xem được mọi màn hình quản trị nhưng không thay đổi được gì. Email của người dùng khác bị che (`a***@gmail.com`).
- Xóa `DEMO_MODE` (hoặc đặt giá trị khác) để tắt demo. Các phiên demo sẽ ngừng hoạt động ngay.

### Đưa lên mạng (Vercel)

1. Đẩy mã nguồn lên GitHub. Repo này đã có sẵn trên đó.
2. Vào [vercel.com/new](https://vercel.com/new) và chọn import repository này.
3. Trong **Settings → Environment Variables**, thêm tất cả cấu hình từ `.env.local`.
   - Dùng database **online** (Neon hoặc Supabase), vì Vercel không kết nối được tới database trên máy bạn.
   - Đặt `NEXT_PUBLIC_BASE_URL` là địa chỉ Vercel của bạn, ví dụ `https://your-app.vercel.app`.
   - Để trống `MAILTRAP_SANDBOX_ID` để email được gửi thật.
4. Bấm **Deploy**.

**Tác vụ tự động (không bắt buộc):** dùng dịch vụ hẹn giờ như [cron-job.org](https://cron-job.org) để gọi định kỳ (kiểu **POST**):
- `https://your-app.vercel.app/api/cron/expire-priority?secret=CRON_SECRET_CUA_BAN` chuyển sách đặt trước cho người kế tiếp khi hết lượt.
- `https://your-app.vercel.app/api/scheduled/due-date-check` gửi nhắc nhở sắp đến hạn trả.

### Lỗi thường gặp

| Lỗi | Cần kiểm tra |
|---|---|
| "Lỗi hệ thống" / không đăng nhập được | `DATABASE_URL` đúng chưa? Database có đang chạy không? Database online cần `?sslmode=require`. |
| Tìm sách bị lỗi | `schema.sql` bật hai tiện ích (`pg_trgm`, `unaccent`) dùng cho tìm kiếm. Kiểm tra phần đó đã chạy không lỗi. |
| Không nhận được email đặt lại mật khẩu | `MAILTRAP_SANDBOX_ID` có đang điền không? Nếu có, email bị giữ trong sandbox. Để trống để gửi thật. |
| Chat AI không trả lời | Thêm `GEMINI_API_KEY` rồi khởi động lại trang. |
| Sửa `.env.local` mà không thấy thay đổi | Dừng trang (Ctrl + C) rồi chạy lại `npm run dev`. |
| Bị đưa về trang đăng nhập | Phiên đăng nhập đã hết hạn, hoặc bạn mở trang admin bằng tài khoản sinh viên. |

### Các thư mục chính

```
app/            Các trang của website (đăng nhập, sinh viên, admin, hỗ trợ...)
app/api/        Mã phía máy chủ cho từng chức năng (mượn, gia hạn, đăng nhập...)
components/     Các phần giao diện (tab admin, tab sinh viên)
lib/            Hàm dùng chung: kết nối database, gửi email, token
database/migrations/  Các cập nhật nhỏ cho database, chạy thủ công trên PostgreSQL
                (không phải migration của Amplify: Amplify đọc thư mục migrations/ ở gốc)
schema.sql      Tạo bảng + tài khoản admin ban đầu
middleware.ts   Chặn sinh viên vào trang admin và chặn khách chưa đăng nhập
```
