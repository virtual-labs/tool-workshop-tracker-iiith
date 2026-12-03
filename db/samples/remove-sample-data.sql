-- Removes everything added by add-sample-data.sql, and nothing else:
-- workshops of sample centres (NCID 90001–90999), sample coordinators
-- (@sample.vlabs.invalid), sample centres, and templates named "… (sample)".
-- Also removes any workshops or templates people added to sample centres while testing.

begin;

update templates set created_by = null
where created_by in (select id from users where email like '%@sample.vlabs.invalid');

delete from workshops
where institute_id in (select id from institutes where ncid between 90001 and 90999);

delete from users where email like '%@sample.vlabs.invalid';

delete from institutes where ncid between 90001 and 90999;

delete from templates where name like '% (sample)';

commit;
