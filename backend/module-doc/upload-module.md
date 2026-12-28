# Uploads

Uploads are infrastructure for admin product image management. There is no standalone `/api/files` endpoint or exported File service abstraction. The active middleware lives in `backend/src/middleware/upload.middleware.ts`; product routes in `admin.route.ts` configure Multer.

## Active upload behavior

- Product creation accepts multipart fields `thumbnail` (required, one file) and `images` (up to five files).
- Adding or replacing a product image uses the single multipart field `image`.
- JPEG, PNG, and WebP are accepted, limited to 5 MB per file. The middleware checks both the declared MIME type and detected file content.
- Multer generates UUID filenames and writes files to `UPLOAD_DIR` (default: `../uploads` relative to the backend process working directory).
- Express serves that directory at `/uploads`; uploaded product image records store URLs such as `/uploads/<filename>`. Seeded demo products instead use the frontend's `/default-img.svg` illustration.
- Docker Compose sets `UPLOAD_DIR=/app/uploads` and mounts the repository's `uploads/` directory there.

The upload middleware is currently attached to admin product routes, not a public upload route. `backend/src/modules/file/file.service.ts` contains file deletion helpers, but it is not the upload middleware and does not provide the larger storage abstraction described in earlier notes. Replacing or deleting a product image invokes the file deletion helper; deleting a product through the admin route only deactivates it and keeps its images.

For endpoint field names and upload error handling, see `backend/src/modules/admin/admin.route.ts`, `backend/src/middleware/upload.middleware.ts`, and `backend/src/middleware/upload-error.middleware.ts`.
