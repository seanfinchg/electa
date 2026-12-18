"use client";

import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Link from "next/link";
import type { ReactNode } from "react";

// A whole-card link. A client component because MUI needs the Link component itself, which
// server components can't pass across the boundary.
export const LinkCard = ({ href, children }: { href: string; children: ReactNode }) => (
  <Card
    variant="outlined"
    className="rounded-card border-line bg-surface shadow-card transition-colors hover:border-line-strong motion-reduce:transition-none"
  >
    <CardActionArea component={Link} href={href} className="h-full p-5 md:p-6">
      {children}
    </CardActionArea>
  </Card>
);
