-- CIT LMS branding for existing databases and new installations.
INSERT INTO public.platform_settings (default_currency)
SELECT 'USD' WHERE NOT EXISTS (SELECT 1 FROM public.platform_settings);

UPDATE public.platform_settings
SET platform_name = 'CIT LMS',
    platform_description = 'CIT LMS is the learning platform for Chennai Institute of Technology, bringing courses, lessons, assessments, progress tracking, and certificates together.',
    logo_black = '/branding/cit-lms-logo-light.png',
    logo_white = '/branding/cit-lms-logo-dark.png',
    favicon = '/branding/cit-lms-icon.png',
    contact_email = 'info@citchennai.net',
    updated_at = now();
