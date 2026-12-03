# API Radar landing page

A static, dependency-free product landing page. The dashboard preview uses clearly labeled illustrative data and does **not** capture traffic. The monitoring packages are published on npm at version 0.1.0.

## Local preview

From the repository root:

```bash
python3 -m http.server 4176 --directory site
```

Visit http://localhost:4176.

## Vercel deployment

Import the repository into Vercel. Keep **Root Directory** at the repository root, select **Other** as the framework preset, leave the build command empty, and use the committed `vercel.json` (`outputDirectory: site`). Alternatively, run `vercel` from the repository root after linking your Vercel project.

The site is plain HTML/CSS/JS; no workspace package build is needed.
