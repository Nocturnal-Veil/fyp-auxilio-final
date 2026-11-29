-- The application reads reference answers only through its server-side
-- service-role client. Do not grant these bank tables to browser roles.
grant usage on schema public to service_role;
grant select on table
  public.devops_questions,
  public.webdev_questions,
  public.aiengineer_questions,
  public.systemdesign_questions,
  public.qaengineer_questions
to service_role;
