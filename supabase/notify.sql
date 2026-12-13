-- Email alerts for new contact-form messages (via Resend).
-- Run once in Supabase → SQL Editor, AFTER schema.sql.
-- First store your two secrets (see README, "Email alerts"), then run this file.

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  api_key text;
  send_to text;
  recent int;
  clean_name text := left(regexp_replace(coalesce(new.name, ''), '[\r\n\t]+', ' ', 'g'), 80);
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  select decrypted_secret into send_to from vault.decrypted_secrets where name = 'notify_email' limit 1;
  if api_key is null or send_to is null then
    return new; -- alerts not set up yet: just save the message
  end if;

  -- Flood protection: stop emailing after 20 messages in an hour (messages are still saved).
  select count(*) into recent from public.messages where created_at > now() - interval '1 hour';
  if recent > 20 then
    return new;
  end if;

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || api_key,
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'from', 'Portfolio website <onboarding@resend.dev>',
      'to', jsonb_build_array(send_to),
      'reply_to', new.email,
      'subject', 'New message from ' || clean_name,
      'text',
        'You have a new message from your website.' || chr(10) || chr(10) ||
        'Name: ' || clean_name || chr(10) ||
        'Email: ' || new.email || chr(10) ||
        'Needs: ' || coalesce(new.need, '') || chr(10) || chr(10) ||
        coalesce(nullif(new.message, ''), '(No message)') || chr(10) || chr(10) ||
        'Reply to this email to answer them, or read it in your dashboard at /admin.'
    )
  );
  return new;
exception when others then
  -- Never let an email problem stop the message from being saved.
  raise warning 'notify_new_message failed: %', sqlerrm;
  return new;
end;
$$;

revoke all on function public.notify_new_message() from public, anon, authenticated;

drop trigger if exists on_new_message on public.messages;
create trigger on_new_message
  after insert on public.messages
  for each row execute function public.notify_new_message();
