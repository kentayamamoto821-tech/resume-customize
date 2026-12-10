# Author vs. Admin — Roles in the Resume Customization Engine

> **Note:** The application has no login or roles today. Anyone who opens it can see and change everything. This document describes how the two planned roles, **author** and **admin**, are meant to differ, so the team agrees on the design before it is built.

---

## In one sentence

- An **author** is a job seeker who works on **their own** resume material.
- An **admin** runs the application and looks after **everyone's** data and the shared settings.

---

## The author

The author is the main user of the product: the person who wants a tailored resume.

**What an author does:**
- Fills in and keeps up to date their own profile: contact details, job title, work history and education.
- Decides what appears on the resume, using the "show on resume" switches.
- Saves the job postings they are applying for.
- Generates AI-tailored resume content for a chosen job, then reviews it.
- Uploads, views and deletes their own PDF documents.
- Uses their own OpenAI key, which only they can use and which expires after a while.

**What an author cannot do:**
- See or change another person's profile, job descriptions, documents or results.
- Change settings that affect everyone, such as which AI model is used.
- Delete other people's accounts.

---

## The admin

The admin keeps the application running smoothly for all authors. An admin is usually not the person writing a resume.

**What an admin does:**
- Sees the list of all people (authors) and can add, correct or remove accounts.
- Helps authors with problems, for example by looking at a profile or job description that doesn't work as expected.
- Removes content that shouldn't be there, such as an unsuitable uploaded file.
- Manages shared settings: which AI model is used, how long OpenAI keys are kept, and size limits for uploads.
- Watches the overall health of the system.

**What an admin should not do:**
- See an author's OpenAI key. Keys stay private to the author.
- Generate or change resume content on an author's behalf without the author knowing.

---

## Side-by-side comparison

| Action | Author | Admin |
|---|---|---|
| Edit own profile, work history and education | ✅ | — |
| See or edit other people's profiles | ❌ | ✅ (for support) |
| Add or delete accounts | ❌ (can only close their own) | ✅ |
| Save and manage job descriptions | ✅ Their own | ✅ All (view and remove) |
| Generate AI resume content | ✅ For themselves | ❌ Not on someone else's behalf |
| Enter an OpenAI key | ✅ Their own, private | ❌ Cannot see authors' keys |
| Upload, view and delete PDFs | ✅ Their own | ✅ All (view and remove) |
| Change AI model, key lifetime, upload limits | ❌ | ✅ |
| See system health | ❌ | ✅ |

---

## How this compares to the application today

Today every visitor effectively has admin powers. They can see the full list of people, edit or delete anyone, see every uploaded document and every saved job description, and the OpenAI key entered on the AI page is shared by everyone using the server.

Introducing the two roles means:
1. **Login:** each person signs in, so the application knows who they are and whether they are an author or an admin.
2. **Ownership:** each profile, job description, document and generated resume belongs to one author.
3. **Separation:** authors see only their own data, and admin-only pages (such as the full list of people and the system settings) are hidden from authors.
4. **Private keys:** each author's OpenAI key is kept separately, so one author's key is never used for another author's request.
