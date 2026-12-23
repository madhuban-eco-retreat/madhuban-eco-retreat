-- Counting a view must not look like an edit.
--
-- increment_blog_views() updates the row, and the shared updated_at trigger then
-- stamped it with now(). The sitemap and the posts' dateModified read that
-- column, so every post seemed to change whenever its page was rebuilt.
-- search_vector is left out because it is recalculated from the other columns.
CREATE OR REPLACE FUNCTION update_blogs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  IF (to_jsonb(NEW) - 'views' - 'updated_at' - 'search_vector')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'views' - 'updated_at' - 'search_vector') THEN
    NEW.updated_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_blogs_updated_at ON blogs;
CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON blogs
  FOR EACH ROW EXECUTE FUNCTION update_blogs_updated_at();
