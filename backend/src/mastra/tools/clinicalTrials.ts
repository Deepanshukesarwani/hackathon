import axios from 'axios';
import { ClinicalTrial } from '../../models/Conversation';

const BASE = 'https://clinicaltrials.gov/api/v2/studies';

export async function fetchClinicalTrials(
  disease: string,
  query: string,
  location?: string,
  maxResults = 60
): Promise<ClinicalTrial[]> {
  const trials: ClinicalTrial[] = [];
  const seen = new Set<string>();

  // Priority order: recruiting first, then active, completed, not-yet
  const statusGroups = [
    ['RECRUITING', 'NOT_YET_RECRUITING'],
    ['ACTIVE_NOT_RECRUITING'],
    ['COMPLETED'],
  ];

  for (const statuses of statusGroups) {
    if (trials.length >= maxResults) break;

    try {
      const params: Record<string, any> = {
        'query.cond': disease || query,
        'filter.overallStatus': statuses.join(','),
        pageSize: Math.min(25, maxResults - trials.length),
        format: 'json',
      };

      // Add location filter if provided
      if (location) {
        params['query.locn'] = location;
      }

      // If query differs from disease, add it as a search term
      if (query && disease && !disease.toLowerCase().includes(query.toLowerCase().split(' ')[0])) {
        params['query.term'] = query.split(' ').slice(0, 3).join(' ');
      }

      const res = await axios.get(BASE, { params, timeout: 15000 });
      const studies = res.data?.studies ?? [];

      for (const study of studies) {
        const proto = study.protocolSection;
        const id = proto?.identificationModule;
        const statusMod = proto?.statusModule;
        const elig = proto?.eligibilityModule;
        const contacts = proto?.contactsLocationsModule;

        const nctId = id?.nctId ?? '';
        if (!nctId || seen.has(nctId)) continue;
        seen.add(nctId);

        const title = id?.briefTitle ?? id?.officialTitle ?? '';
        const overallStatus = statusMod?.overallStatus ?? statuses[0];
        const eligText = elig?.eligibilityCriteria ?? 'See trial details on ClinicalTrials.gov.';

        const locationList = (contacts?.locations ?? [])
          .slice(0, 5)
          .map((l: any) => [l.city, l.state, l.country].filter(Boolean).join(', '))
          .filter(Boolean);

        const centralContact = contacts?.centralContacts?.[0];
        const contact = centralContact
          ? [centralContact.name, centralContact.email, centralContact.phone]
              .filter(Boolean)
              .join(' | ')
          : 'See ClinicalTrials.gov';

        if (title) {
          trials.push({
            title,
            status: overallStatus,
            eligibility: eligText.slice(0, 800),
            locations: locationList,
            contact,
            nctId,
            url: `https://clinicaltrials.gov/study/${nctId}`,
          });
        }
      }
    } catch (err: any) {
      console.error(`ClinicalTrials (${statuses.join(',')}) error:`, err.message);
    }
  }

  return trials.slice(0, maxResults);
}
