-- The photos of three reports were cut again and now go by a new name, because the site serves its files with a cache
-- of a year: a browser that once loaded the old picture would keep showing it under the old name. This points the
-- reports at the new names; a report whose photo was changed in the meantime keeps its own.

update public.posts
set photo_path = photo.new_path
from (
	values
		('/media/efteling-meet.webp', '/media/efteling-groep.webp'),
		('/media/isekaicon-guess-the-anime.webp', '/media/isekaicon-zaal.webp'),
		('/media/zomerse-picknick.webp', '/media/picknick-groep.webp')
) as photo (old_path, new_path)
where public.posts.photo_path = photo.old_path;
