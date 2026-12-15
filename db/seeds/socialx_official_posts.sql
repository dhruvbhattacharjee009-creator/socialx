-- SOCIALX official launch-feed seed.
-- Run once after creating the official account with profile username = 'socialx'.
-- Idempotent: rerunning this file will not duplicate these posts.
INSERT INTO posts (author_id, content, visibility)
SELECT p.user_id, seed.content, 'public'::post_visibility
FROM profiles p
CROSS JOIN (VALUES
  ('Welcome to SOCIALX. A space to connect with people, share what you are creating, and build in public. This is our official account — follow along for product updates.'),
  ('More than a feed. SOCIALX brings your people, projects, ideas, and conversations into one place. Discover people, follow creators, and keep building.'),
  ('Build Logs are about progress, not perfection. Share what you are learning, what you shipped, what challenged you, and what you want to try next.'),
  ('Your community should feel useful. Find people with shared interests, start conversations, create group chats, and turn good ideas into collaborations.'),
  ('We are building SOCIALX with feedback from the community. Tell us what feels great, what feels confusing, and what would make the experience better.')
) AS seed(content)
WHERE lower(p.username) = 'socialx'
  AND NOT EXISTS (
    SELECT 1 FROM posts existing
    WHERE existing.author_id = p.user_id AND existing.content = seed.content
  );
