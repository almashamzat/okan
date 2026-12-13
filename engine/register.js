// The public register: every request, every decision and its reasons, and anonymous
// consent counts. It never contains names, phone numbers or anything that points to a person.
// Panel members appear by role only.

export async function publicRegister({ store, desk }) {
  const requests = await desk.listRequests();
  const consents = await store.list('consents');
  const rows = requests.map(r => {
    const mine = consents.filter(c => c.requestId === r.id);
    const granted = mine.filter(c => c.decision === 'granted');
    const withdrawn = granted.filter(c => c.withdrawnAt).length;
    return {
      id: r.id,
      sample: r.sample || false,
      submittedAt: r.createdAt,
      requester: r.requester,
      title: r.title,
      purpose: r.purpose,
      data: r.data,
      access: r.access,
      benefit: r.benefit,
      durationMonths: r.durationMonths,
      status: r.status,
      votes: r.votes.map(v => ({ role: v.role, vote: v.vote, reason: v.reason, conditions: v.conditions, at: v.at })),
      decision: r.decision,
      consent: {
        agreed: granted.length,
        stillActive: r.status === 'approved' ? granted.length - withdrawn : 0,
        withdrawn,
        saidNo: mine.filter(c => c.decision === 'refused').length
      }
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    rules: desk.rules,
    totals: {
      requests: rows.length,
      approved: rows.filter(r => r.status === 'approved').length,
      declined: rows.filter(r => r.status === 'declined').length,
      pending: rows.filter(r => r.status === 'pending').length
    },
    requests: rows
  };
}
