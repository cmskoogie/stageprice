# 🏠 StagePrice — Deployment Guide

## What You're Doing
You're taking the StagePrice app and putting it on the internet so anyone with the link can use it. It'll be free to host and take about 15-20 minutes.

You need **3 things** (all free):
1. A **GitHub** account (where your code lives)
2. **Node.js** installed on your computer (runs the code)
3. A **Vercel** account (puts it on the internet)

---

## Step 1: Install Node.js (skip if you already have it)

1. Go to **https://nodejs.org**
2. Download the **LTS** version (the green button)
3. Run the installer — just click Next through everything
4. To verify it worked, open **Terminal** (Mac) or **Command Prompt** (Windows) and type:
   ```
   node --version
   ```
   You should see a version number like `v20.11.0`. If you do, you're good.

---

## Step 2: Create a GitHub Account (skip if you have one)

1. Go to **https://github.com**
2. Click **Sign Up** and create a free account
3. Verify your email

---

## Step 3: Set Up the Project on Your Computer

1. **Download the project zip** from this chat (the `stageprice-project.zip` file)

2. **Unzip it** — you'll get a folder called `stageprice`

3. **Open Terminal** (Mac) or **Command Prompt** (Windows)

4. **Navigate to the folder.** For example, if you unzipped it to your Downloads:
   ```
   cd ~/Downloads/stageprice
   ```
   On Windows:
   ```
   cd C:\Users\YourName\Downloads\stageprice
   ```

5. **Install the app's dependencies:**
   ```
   npm install
   ```
   This will take 30-60 seconds. You'll see some progress bars.

6. **Test it locally** (optional but recommended):
   ```
   npm run dev
   ```
   Open your browser and go to **http://localhost:5173** — you should see the StagePrice app! Press `Ctrl+C` in the terminal to stop it when you're done looking.

---

## Step 4: Push It to GitHub

1. **Install Git** if you don't have it:
   - Mac: It's usually pre-installed. Type `git --version` to check.
   - Windows: Download from **https://git-scm.com** and install.

2. **Create a new repository on GitHub:**
   - Go to **https://github.com/new**
   - Repository name: `stageprice`
   - Keep it **Public** (free hosting requires this)
   - Do NOT check "Add a README" or any other boxes
   - Click **Create repository**

3. **GitHub will show you some commands.** Ignore those. Instead, in your terminal (make sure you're still in the `stageprice` folder), run these commands **one at a time**:

   ```
   git init
   ```
   ```
   git add .
   ```
   ```
   git commit -m "Initial commit - StagePrice app"
   ```
   ```
   git branch -M main
   ```
   ```
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/stageprice.git
   ```
   ⚠️ **Replace `YOUR_GITHUB_USERNAME` with your actual GitHub username!**

   ```
   git push -u origin main
   ```
   It may ask for your GitHub username and password. If it asks for a password, you may need a **Personal Access Token** instead:
   - Go to **https://github.com/settings/tokens**
   - Click **Generate new token (classic)**
   - Give it a name, check the **repo** box
   - Click Generate, **copy the token**
   - Use that token as your password

4. **Refresh your GitHub repo page** — you should see your files there!

---

## Step 5: Deploy to Vercel (The Magic Part)

1. Go to **https://vercel.com**
2. Click **Sign Up** → **Continue with GitHub**
3. Authorize Vercel to access your GitHub
4. Click **Add New Project**
5. You should see your `stageprice` repo listed — click **Import**
6. Vercel auto-detects it's a Vite project. **Don't change any settings.**
7. Click **Deploy**
8. Wait about 60 seconds...
9. 🎉 **You'll get a URL like `stageprice-abc123.vercel.app`!** That's your live app!

---

## Step 6: (Optional) Custom Domain

If you want a nicer URL like `stageprice.com`:

1. Buy a domain from **Namecheap** or **Google Domains** (~$10-12/year)
2. In your Vercel dashboard, go to your project → **Settings → Domains**
3. Add your domain and follow the DNS instructions Vercel gives you

---

## Making Changes Later

Whenever you want to update the app:

1. Edit the files on your computer
2. Open terminal in the `stageprice` folder
3. Run:
   ```
   git add .
   git commit -m "Description of what you changed"
   git push
   ```
4. Vercel automatically detects the push and redeploys in ~60 seconds. Done!

---

## Troubleshooting

**"npm is not recognized"** → Node.js isn't installed properly. Restart your terminal after installing.

**"git is not recognized"** → Git isn't installed. Download from https://git-scm.com

**Build fails on Vercel** → Check the build logs on Vercel's dashboard. Usually it's a typo in the code. You can always come back here and ask me to help fix it.

**The app looks different locally vs deployed** → Clear your browser cache (Ctrl+Shift+R).

---

## What You Have Now

✅ A live web app with a shareable URL
✅ Free hosting (Vercel's free tier handles thousands of visitors)
✅ Auto-deploys when you push code changes
✅ HTTPS (secure) out of the box
✅ Works on phones and tablets too

## What Comes Next (When You're Ready)

- Add user accounts so each staging company gets their own login
- Save quotes to a database so they persist
- Add the real Shopify API integration
- Add PDF quote export
- Charge a monthly subscription ($49-99/mo is standard for niche SaaS)
