-- Hosts read these steps on My Retreat Journey, so they are written for hosts.
update public.task_templates t set action = v.action
from (values
  ('AUD-01', 'Confirm what kind of retreat this is and who makes the decisions.'),
  ('P0-01',  'Learn your goals, group size, preferred dates and the experience you want.'),
  ('P0-09',  'Confirm whether you are selling tickets or renting the venue privately.'),
  ('P0-06',  'Send your venue quote: nightly rates, cleaning, taxes and the deposit amount.'),
  ('P0-07',  'Agreement signed and deposit paid. The balance is charged 30 days before arrival.'),
  ('P1-01',  'Fill in your retreat design brief: the purpose and how you want guests to feel.'),
  ('P1-09',  'Complete the Know Your Ideal Guest exercise for one main audience.'),
  ('P2-01',  'Confirm your arrival and departure dates and venue option. Two nights minimum.'),
  ('P2-08',  'Work out meals for your number of nights, and update your quote if dates change.'),
  ('P2-09',  'Keep your costs, income and profit up to date as you make choices.'),
  ('P4-02',  'Check your guest registration page before you share it.'),
  ('P6-01',  'Keep your guest list current: guests, hosts and staff.'),
  ('P10-01', 'After the retreat, go over final charges and vendor bills together and close out.')
) as v(code, action)
where t.template_code = v.code;
-- These two are the host's own steps.
update public.task_templates set responsible_role = 'host' where template_code in ('P2-09', 'P4-02');
