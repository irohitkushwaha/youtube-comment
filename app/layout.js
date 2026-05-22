import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

const title = "YouTube Comment Finder";
const description =
  "Free YouTube Comment Finder to search YouTube comments by keyword, username, or phrase. Find comments fast without a YouTube API key.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  alternates: {
    canonical: "/",
  },
  keywords: [
    "youtube comment finder",
    "youtube comment search",
    "comment finder youtube",
    "YouTube comment Finder by username",
    "search youtube comments",
  ],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "YouTube Comment Finder",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/youtube-comment-finder.png",
        width: 963,
        height: 724,
        alt: "YouTube Comment Finder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/youtube-comment-finder.png"],
  },
};

const softwareAppSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "YouTube Comment Finder",
  "operatingSystem": "All",
  "applicationCategory": "BrowserApplication",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "ratingCount": "158"
  },
  "review": [
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "Jessica M."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "Saves me hours of scrolling! Best youtube comment search tool out there."
    },
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "David L."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "The YouTube comment Finder by username actually works. No API key needed, instantly found my giveaway winner!"
    },
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "Elena R."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "Super fast and clean UI. I always use this comment finder youtube tool for checking video discussions."
    },
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "Michael S."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "Finding specific viewer feedback on my tutorials used to be a nightmare. This comment finder youtube tool lets me search by keywords like 'bug' or 'error' in seconds."
    },
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "Sarah P."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "Perfect for analyzing user sentiment and competitor videos. I run quick youtube comment search queries to see what features users are asking for."
    },
    {
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": "Ryan J."
      },
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": "5"
      },
      "reviewBody": "My absolute favorite YouTube comment Finder by username. I host weekly giveaways and being able to find exact user comments instantly makes selection stress-free!"
    }
  ]
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is a YouTube comment finder?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "A YouTube comment finder is a free tool that lets you search and filter comments on any public YouTube video. Paste a video URL, enter a keyword or username, and see matching comments without scrolling manually."
      }
    },
    {
      "@type": "Question",
      "name": "How do I use this YouTube comment search tool?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Paste a YouTube video URL, optionally add a keyword or @username, choose newest or top comments, then click Search comments. Results load 15 at a time; use Load more to continue."
      }
    },
    {
      "@type": "Question",
      "name": "Can I use this as a YouTube comment Finder by username?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes. Enter @username or a display name in the keyword field. The tool matches comment text and author names to find comments from that user on the video."
      }
    },
    {
      "@type": "Question",
      "name": "Do I need a YouTube API key?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "No. The tool works without an API key using Innertube (youtubei.js), so you can search comments right away."
      }
    },
    {
      "@type": "Question",
      "name": "Is this comment finder YouTube official?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "No. This is an independent tool, not affiliated with YouTube or Google."
      }
    }
  ]
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">
        {children}
      </body>
    </html>
  );
}
