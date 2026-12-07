import { tool } from 'langchain';
import { z } from 'zod';

const universityInformation = [
  { topic: 'attendance', information: 'Students must maintain a minimum attendance of 75%.' },
  { topic: 'examination', information: 'End-term examinations begin on December 15.' },
  { topic: 'fees', information: 'The semester fee payment deadline is December 5.' },
  { topic: 'library', information: 'The library is open from 8 AM to 10 PM.' },
  { topic: 'assignments', information: 'Late submissions carry a penalty of 10% per day.' },
  { topic: 'scholarship', information: 'Students with a CGPA above 9 are eligible to apply for a merit scholarship.' }
];

export function lookupUniversityInformation(topic) {
  const normalized = topic.trim().toLowerCase();
  return universityInformation.find((entry) => entry.topic === normalized)?.information;
}

export const universityTool = tool(({ topic }) => {
  const result = lookupUniversityInformation(topic);
  console.log('[internal] get_university_information', result ? topic.toLowerCase() : '(no match)');
  return result ?? 'No information is available for this topic.';
}, {
  name: 'get_university_information',
  description: 'Find the policy for one university topic.',
  schema: z.object({
    topic: z.string().trim().min(1).describe('One topic: attendance, examination, fees, library, assignments, scholarship, or another topic to check.')
  })
});
