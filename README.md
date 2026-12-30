World of Stone — public site and admin for the Cunupia workshop.

Agents start at [`AGENTS.md`](AGENTS.md), then [`DESIGN.md`](DESIGN.md) and [`ROADMAP.md`](ROADMAP.md).

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Environment Variables

Set these in your `.env.local` file to control contact/social links:

```bash
NEXT_PUBLIC_SITE_URL=https://world-of-stone.vercel.app
NEXT_PUBLIC_POCKETCARD_URL=https://pocketcard.example/world-of-stone
NEXT_PUBLIC_MAPS_URL=https://maps.app.goo.gl/8q9uzZbqeAodc49x9
NEXT_PUBLIC_XENOVIA_LINK_URL=https://xenoviatech.com
NEXT_PUBLIC_COMPANY_NAME=World of Stone
NEXT_PUBLIC_COMPANY_ADDRESS=#106 Bejucal Road, Cunupia, Trinidad and Tobago
NEXT_PUBLIC_DIRECT_PHONE_NUMBER=+18680000000
NEXT_PUBLIC_COMPANY_EMAIL=info@worldofstone.tt
NEXT_PUBLIC_COMPANY_WEBSITE=worldofstone.tt
```

- `NEXT_PUBLIC_POCKETCARD_URL`: World of Stone PocketCard URL shown in footer and contact page
- `NEXT_PUBLIC_MAPS_URL`: map/location link shown in footer social links
- `NEXT_PUBLIC_XENOVIA_LINK_URL`: destination for the "Built by Xenovia Tech" footer link (PocketCard or website)
- `NEXT_PUBLIC_COMPANY_NAME`: company name printed on quote PDFs
- `NEXT_PUBLIC_COMPANY_ADDRESS`: company address printed on quote PDFs
- `NEXT_PUBLIC_DIRECT_PHONE_NUMBER`: primary phone shown for quote documents/contact actions
- `NEXT_PUBLIC_COMPANY_EMAIL`: company email printed on quote PDFs
- `NEXT_PUBLIC_COMPANY_WEBSITE`: website shown in quote PDF footer

## Quote Workflow Updates (2026-07-13)

Completed:

- Admin jobs page now has a dedicated **Create Quote** action
- Quote payment terms now support:
  - 50% down, 50% on completion
  - Payment on completion
- New quote/job numbers are generated as 6-digit values, starting from `000000`
- Client selection in the jobs form auto-fills key quote fields
- Quote PDF now includes a richer company header/contact block and payment terms
- Public quote page now displays payment terms directly on-screen

Pending:

- Add automated tests for payment terms and 6-digit numbering behavior
- Decide and execute legacy quote number migration strategy (old vs new format)
- Final visual polish pass for jobs/quotes UI consistency

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for
Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the
[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
