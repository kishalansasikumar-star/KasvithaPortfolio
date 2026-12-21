# Kasvitha Portfolio

Static artist portfolio with a Supabase content management panel at `/kasvithaadmin`.
The generated pages are ready to deploy to Vercel as a static site.

## Public pages

- `/`: short introduction, up to six featured artworks, an About preview, career highlights, up to three awards and contact links.
- `/gallery/`: full gallery with category filters, search and original-quality image viewing.
- `/about/`: biography, art practice and personal details.
- `/education-experience/`: teaching experience, education, training and skills. Available through its own navigation link and the centred button below the biography.
- `/awards-exhibitions/`: complete awards and exhibition history.
- `/research/`: research details and links to request copies.
- `/contact/`: contact information and the email-app enquiry form.

All pages read the same published Supabase content, so admin edits appear wherever that content is used. Publishing content does not require rebuilding the pages. Do not reimport the initial seed over existing published content.

For layout changes, edit `scripts/site-template.html` and `scripts/build-site.py`, then run `python scripts/build-site.py`. This generates all seven HTML pages, shared `assets/site.css` and `assets/site.js`, and the sitemap. Each page has a unique title, description, canonical URL and structured data. The Home SEO settings remain editable in the admin panel; detail-page metadata is maintained in the build script.

## One-time Supabase setup

1. Open the `KasvithaPortfolio` Supabase project, then **SQL Editor > New query**.
2. Paste and run [supabase/setup.sql](supabase/setup.sql). This creates the content table, admin allowlist, Row Level Security policies, explicit API grants and media bucket.
3. Open **Authentication > Users > Add user > Create new user**. Enter the admin email and a strong password. Enable **Auto Confirm User** for this manually created admin. Never put the password in source code or send it in chat.
4. In SQL Editor run the following with the same email:

   ```sql
   insert into public.portfolio_admins (user_id)
   select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
   on conflict do nothing;
   ```

5. Verify that one row exists in `portfolio_admins`. Regular authenticated accounts cannot edit content.
6. If this project is only for the portfolio admin, disable public signups in **Authentication > Sign In / Providers > Email**. Keep email/password sign-in enabled. Database permissions already require allowlist membership.
7. Open `/kasvithaadmin`, sign in and select **Publish changes** once to initialise the content document. The artwork gallery starts empty.

The public URL and publishable key are already set in [assets/config.js](assets/config.js). These are intended for the browser. Never add a secret or service-role key. The database password is not used by this website.

## Local preview

```powershell
python -m http.server 4174 --bind 127.0.0.1
```

Open `http://127.0.0.1:4174/` and `http://127.0.0.1:4174/kasvithaadmin/`.
Use an HTTP server rather than `file://`. Netlify serves `/kasvithaadmin` through `netlify.toml`.

## Managing content

- Edit home, biography, personal facts, education, skills, awards, exhibitions, research, experience, contacts, navigation, footer, logos and search metadata.
- Add, edit, delete and reorder collection entries. Home statistics are editable separately; update them when totals change.
- In an artwork's **Category** dropdown, select **+ Add new category…**, enter a name and select **Add category**. The new category is selected for that artwork and becomes available for other artworks. Publish to save it and show its filter on the public gallery. Existing categories remain available; duplicate names are rejected.
- Select **Add artwork**, enter the painting title, category, year, medium and dimensions once, then use **Painting photos > Upload photos** to select different angles or close-ups of that same painting. Up to 20 photos belong to one artwork; adding 10 angle photos creates one gallery card. The separate batch-artwork uploader has been removed.
- Choose **Set as cover** to select the gallery photo, use the arrows to reorder photos, or **Remove** to remove a photo from this painting. Removing a cover automatically promotes the next remaining photo. At least one photo is required before publishing. Original JPEG, PNG or WebP files may be up to 10 MB each; oversized originals are rejected rather than recompressed to fit.
- Artwork originals are uploaded unchanged to `originals/`, preserving the source file bytes and dimensions. A separate WebP preview, no larger than 2000px, is saved to `images/`. The gallery uses the preview; the lightbox loads the original and offers an **Open original image** link. Slow original downloads depend on the visitor's connection; a failed original request falls back to the preview with a clear message.
- Upload progress and per-file errors show which painting photos succeeded. Only successful original/preview pairs are attached to the painting. A failed preview upload triggers cleanup of its new original. If cleanup also fails, the error identifies an unused file for removal in Media library. Failed files can be selected again.
- Visitors open the gallery cover to view the painting, then choose an angle thumbnail or use the arrows to browse its photos in original quality. Separate **Previous painting / Next painting** controls browse other artworks. Each angle has its own original-image link.
- Existing artworks without a photo list still work as single-photo paintings; editing them supports adding further angles. Previously compressed images cannot be restored to original quality; upload the source image again.
- Upload a CV PDF up to 10 MB from **Branding & CV**. CV download links update together. Research document links are editable individually in each research entry.
- Select **Publish changes** to save the content document. Draft edits are held in the current tab and are not saved automatically. Leaving the page warns about unpublished changes.
- **View portfolio** shows the published page, not the current unpublished draft.
- Uploads take effect immediately in Storage. Images appear in the public gallery after publishing. Removing an artwork leaves its original and preview in the media library. Unused files can be permanently deleted after references have been removed and published. Originals use more storage and transfer bandwidth than previews; both files count towards the free plan limits.
- **Export content backup** downloads text and media URLs. It does not download media files. Keep separate copies of original images and PDFs.
- Change the admin password from **Account**. Manage a lost account through the Supabase Authentication dashboard.
- **Account > Change login email** shows the current address and accepts a new email plus confirmation. Supabase handles verification; with Secure email change enabled, confirm the instructions in both the old and new inboxes. Until confirmation completes, continue using the old login. **Check verification status** refreshes the current and pending address. Admin access is tied to the user UUID, so changing email retains the account's existing admin rights. This does not change the public contact email or publish portfolio changes.
- For email-change links, configure **Authentication > URL Configuration** with the deployed website's Site URL and allow its exact `/kasvithaadmin/` redirect URL. Add `http://127.0.0.1:4174/kasvithaadmin/` when testing locally. Keep Secure email change enabled. Email delivery depends on Supabase mail configuration; production use may require custom SMTP. After confirming, return to the admin panel and check verification status or sign in with the new address. Email confirmation callbacks are not used to auto-sign in.

The original 75 artworks and extracted artwork images have been removed. Logos and the CV are retained. `assets/cms-defaults.json` contains the remaining initial content, field definitions and trusted HTML templates. The original public layout and animations are retained.

## Behaviour and limits

Public reads use the Data API. Content writes and storage changes require a user in `portfolio_admins`. Permissions are enforced by the database as well as the UI. Ordinary edited text is rendered as text, not HTML. Image and link URLs are checked before publishing and rendering. New uploads use unique filenames and do not overwrite live files.

Publishing checks the content version to prevent a stale tab overwriting another publication. On a conflict, export the draft before reloading the latest content. There is one published document, with no server-side draft or revision history.

If Supabase is unavailable or not yet configured, the public site shows bundled initial content with an empty gallery. Updates appear on a fresh page load. The contact form still opens the visitor's email app with `mailto:`; it does not send or store messages on a server.

The Supabase JavaScript SDK is pinned to 2.89.0 and loaded from jsDelivr. Google Fonts and Supabase require internet access. The admin session is stored in session storage and is not shared with the public page.

## Verification

Production URL: https://kasvitha-artist.vercel.app/. The HTML canonical is authoritative, so previously published CMS settings cannot restore the retired Netlify URL. When changing domains, update the HTML canonical, social metadata, robots.txt, sitemap.xml and bundled defaults together; also update the CMS website URL on its next publication. Existing published artwork content does not need to be replaced or reimported.

After deploying these files to Vercel, verify the HTTPS URL-prefix property in Google Search Console using the ownership meta tag in index.html. Submit https://kasvitha-artist.vercel.app/sitemap.xml and use URL Inspection to request indexing of the homepage. Adding the tag alone does not complete verification. Search ranking and indexing are controlled by Google and are not guaranteed. If access to the old Netlify site is recovered, configure a permanent redirect there to the new site.

JavaScript syntax, content validation and simulated editing/publishing flows can be checked locally. Live login, database policies, storage uploads and publishing require the SQL setup and admin user. A local preview alone does not verify those live operations.

Official references: [password authentication](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [API keys and RLS](https://supabase.com/docs/guides/getting-started/api-keys).
