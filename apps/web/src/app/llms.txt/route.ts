import { SITE, EMIRATES, PROFESSIONS } from '@ddots/shared';
import { rolePageStaticParams } from '../jobs/[slug]/role-jobs';

export const dynamic = 'force-static';
export const revalidate = 86400;

/** llms.txt — plain-language site summary for AI answer engines (GEO). https://llmstxt.org */
export function GET() {
  const u = (p: string) => `${SITE.url}${p}`;
  const roles = rolePageStaticParams().map((r) => `- [${r.slug.replace(/-/g, ' ')}](${u(`/jobs/${r.slug}`)})`);
  const body = `# ${SITE.name}

> ${SITE.name} (${SITE.domain}) is a free UAE job portal for jobs in Dubai, Abu Dhabi, Sharjah, Ajman, Ras Al Khaimah, Fujairah and Umm Al Quwain. Jobseekers search and apply for free, online or via WhatsApp. Employers post jobs free; listings are reviewed and shared with WhatsApp job groups of 120,000+ members.

Key facts:
- Coverage: all 7 emirates of the UAE, all industries (driving, healthcare, finance, sales, construction, hospitality, IT, education, admin, security).
- Job listings expire automatically 7 days after posting, so vacancies are recent.
- Free for jobseekers. Genuine employers never charge candidates for a job.
- Free tools: CV builder, ATS CV checker, salary guide and calculator, WPS calculator, job scam checker, visa and Golden Visa guides, interview preparation.

## Main pages
- [All jobs in UAE](${u('/jobs')})
- [Walk-in interviews](${u('/walk-in-interviews')})
- [Urgent job vacancies in Dubai](${u('/jobs/urgent-job-vacancies-dubai')})
- [Urgent hiring UAE](${u('/jobs/urgent-hiring-uae')})
- [Part time jobs in Dubai](${u('/jobs/part-time-jobs-dubai')})
- [Part time jobs in Abu Dhabi](${u('/jobs/part-time-jobs-abu-dhabi')})
- [Part time jobs in UAE](${u('/jobs/part-time-jobs-uae')})
- [Jobs in Dubai for freshers](${u('/jobs/fresher-jobs-dubai')})
- [Fresher jobs in UAE](${u('/jobs/fresher-jobs-uae')})
- [Visa provided jobs](${u('/jobs/visa-provided')})
- [Remote jobs UAE](${u('/jobs/remote')})
- [Companies hiring in UAE](${u('/companies')})
- [UAE WhatsApp job groups](${u('/whatsapp-groups')})
- [Salary guide](${u('/salary-guide')})
- [UAE jobs market insights](${u('/market-insights')})
- [Visa guide](${u('/visa-guide')})
- [How to find a job in UAE](${u('/resources/how-to-find-a-job-in-uae')})
- [Getting a job on a visit visa](${u('/resources/job-on-visit-visa-uae')})
- [UAE government jobs guide](${u('/resources/government-jobs-uae')})
- [UAE labour law guide](${u('/resources/uae-labour-law')})
- [Medical licences in UAE: DHA, DOH (HAAD), MOHAP](${u('/resources/medical-licence-uae')})
- [How to file a MOHRE complaint](${u('/resources/mohre-complaint')})
- [UAE unemployment insurance (ILOE)](${u('/resources/unemployment-insurance-uae')})
- [UAE gratuity calculator](${u('/tools/gratuity-calculator')})
- [Leave salary calculator](${u('/tools/leave-salary-calculator')})
- [UAE overtime calculator](${u('/tools/overtime-calculator')})
- [All career resources](${u('/resources')})
- [Career blog](${u('/blog')})
- [Post a job (employers)](${u('/post-a-job')})

## Professional communities (forums, jobs, licensing help)
${PROFESSIONS.map((p) => `- [${p.name} in UAE](${u(`/professionals/${p.slug}`)})`).join('\n')}

## Jobs by emirate
${EMIRATES.map((e) => `- [Jobs in ${e.name}](${u(`/jobs-in/${e.slug}`)})`).join('\n')}

## Jobs by role
${roles.join('\n')}

## Contact
- Email: ${SITE.email}
- Sitemap: ${u('/sitemap.xml')}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
