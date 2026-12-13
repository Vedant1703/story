// Postcard (T0.5): the contact form shell. A server component that hands the copy from content to
// the client form, so the browser gets only the strings it shows.
import { site } from "#content";
import { PostcardForm } from "./PostcardForm";

export function Postcard({ headingLevel = 2 }: { headingLevel?: 2 | 3 | 4 }) {
  return (
    <PostcardForm
      copy={site.postcard}
      email={site.contact.email}
      recipient={site.name}
      headingLevel={headingLevel}
    />
  );
}
