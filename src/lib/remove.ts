import { cloud } from './cloud';
import { store } from './store';

/** Delete here and in the cloud copy, so the next sync cannot bring it back. */
async function removeRemote(table: 'analyses' | 'investigations', id: string) {
  if (!cloud || !(await cloud.auth.getSession()).data.session) return;
  const { error } = await cloud.from(table).delete().eq('id', id);
  if (error) throw new Error(`The cloud copy could not be deleted (${error.message}). Nothing was removed.`);
}
export async function removeAnalysis(id: string) {
  await removeRemote('analyses', id);
  await store.deleteAnalysis(id);
}
export async function removeInvestigation(id: string) {
  await removeRemote('investigations', id);
  await store.deleteInvestigation(id);
}
