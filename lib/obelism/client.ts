"use client";

// The Visual Editor opens the site with `_storyblok` in the URL: editors' visits stay out of analytics and test results.
export function isEditingContent(): boolean {
  return new URLSearchParams(window.location.search).has("_storyblok");
}
