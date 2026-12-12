-- Starter content — run once, after schema.sql. Everything here is editable in the dashboard.
-- Skips any table that already has content, so it won't create duplicates if run twice.

insert into public.site(key,data) values ('main', '{"available":true,"tag":"Available for new projects","headline":"Websites that help businesses","accent":"grow.","lede":"I''m Ann, a web designer and developer. I design and build fast, good-looking websites and AI-powered tools that bring businesses more customers and save them time.","facts":[["Design + code","One person, start to finish"],["Tech + AI","Smart features built in"],["M.Eng","Computer engineering"]],"marquee":["Web design","Web development","AI assistants","Landing pages","Business websites","Automation","Responsive builds","Brand-led design"],"tools":["HTML","CSS","JavaScript","Tailwind","Figma","WordPress","Supabase","AI APIs"],"services_intro":"From a first website to a smarter one. I handle the design, the build and the details, so you get one clear result instead of juggling a designer and a developer.","work_intro":"A look at the kind of websites and tools I make: clear structure, strong visuals, and features that do real work for the business.","process_intro":"A simple process with no guesswork. You see the design before anything is built, and you stay in the loop at every step.","about_title":"Designer''s eye,","about_accent":"engineer''s head","about_lead":"I started out in graphic design and print, then trained as a computer engineer. Now I bring both to the web.","about_body":"That mix is what my clients get: websites that look considered and on-brand, built on solid code that loads fast and works on every screen. Where it helps, I add AI, like assistants that answer customer questions or tools that cut hours of admin.\n\nI care about the details most people skip, and I explain things plainly, so you always know what you''re getting.","path":[["Design roots","Graphic design and print"],["B.Eng","Electronics and Computer Engineering, Nnamdi Azikiwe University"],["M.Eng","Computer and Control Engineering, Nnamdi Azikiwe University"],["Today","Web design, development and AI builds"]],"photo":"","contact_title":"Let''s build something","contact_accent":"great.","contact_lead":"Tell me about your business and what you need. I''ll reply with ideas, a clear plan and a quote.","email":"","instagram":"","x":"","facebook":"","linkedin":"","footer":"Web design, development and AI builds for growing businesses"}'::jsonb) on conflict (key) do nothing;

insert into public.services(title,description,bullets,icon,position)
select * from (values
  ('Website design','A look built around your brand, so customers trust you the moment the page loads.',array['Brand-led visual design','Layouts that guide visitors to act','Mobile-first screens']::text[],'design',0),
  ('Website development','Clean, fast, responsive sites that are easy for you to update and easy for Google to find.',array['Fast loading on every device','Search-friendly structure','Forms, bookings and payments']::text[],'code',1),
  ('AI-powered features','Smart tools that work while you sleep: answering questions, capturing leads and cutting admin.',array['Website chat assistants','Automated replies and follow-ups','Custom tools for your workflow']::text[],'ai',2)
) v where not exists (select 1 from public.services);

insert into public.steps(title,description,note,position)
select * from (values
  ('Discover','We talk about your business, customers and goals. I learn what success looks like for you.','A short call',0),
  ('Design','I design the look and layout first. You review it and we refine it until it feels right.','You approve before build',1),
  ('Build','I turn the design into a fast, responsive website and add any smart features you need.','Tested on every screen',2),
  ('Launch','Your site goes live. I show you how to manage it and stay on hand for support.','Ready to grow',3)
) v where not exists (select 1 from public.steps);

-- Sample concepts (marked is_sample). Replace them with real projects in the dashboard.
insert into public.projects(title,summary,tags,illustration,featured,is_sample,position)
select * from (values
  ('Boutique online store','A bold storefront that turns browsers into buyers, with quick checkout on mobile.',array['Web design','E-commerce']::text[],'store',true,true,0),
  ('AI customer assistant','A chat helper that answers common questions and books calls around the clock.',array['AI','Automation']::text[],'chat',false,true,1),
  ('Business dashboard','One clear view of sales and bookings, so the owner knows where things stand.',array['Web app','Data']::text[],'dash',false,true,2)
) v where not exists (select 1 from public.projects);
