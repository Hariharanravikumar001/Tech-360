'use strict';

/**
 * Scores all technicians against a ticket's category, subcategory, department, priority,
 * technician availability, and current active workload.
 */
function rankTechniciansForTicket(repo, ticketInput) {
  const technicians = repo.getCollection('technicians');
  const users = repo.getCollection('users');
  const departments = repo.getCollection('departments');

  const categoryLower = String(ticketInput.category || '').toLowerCase();
  const subcategoryLower = String(ticketInput.subcategory || '').toLowerCase();
  const subjectLower = String(ticketInput.subject || '').toLowerCase();

  const candidates = technicians.map((tech) => {
    const user = users.find((u) => u.id === tech.userId);
    const dept = departments.find((d) => d.id === tech.departmentId);

    // Availability score (0 - 25)
    let availabilityScore = 0;
    if (tech.availability === 'Online') availabilityScore = 25;
    else if (tech.availability === 'Busy') availabilityScore = 10;
    else availabilityScore = 0;

    // Skill match score (0 - 40)
    let bestSkillMatch = 0;
    const matchedSkills = [];
    for (const skill of tech.skills || []) {
      const sLower = skill.name.toLowerCase();
      if (
        sLower === subcategoryLower ||
        sLower === categoryLower ||
        subjectLower.includes(sLower) ||
        categoryLower.includes(sLower)
      ) {
        const pts = Math.min(40, skill.proficiency * 8);
        matchedSkills.push(`${skill.name} (${skill.proficiency}/5)`);
        if (pts > bestSkillMatch) bestSkillMatch = pts;
      }
    }

    // Department alignment score (0 - 10)
    let deptScore = 0;
    if (ticketInput.departmentId && tech.departmentId === ticketInput.departmentId) {
      deptScore = 10;
    } else if (dept && dept.name.toLowerCase().includes(categoryLower) && categoryLower.length > 0) {
      deptScore = 10;
    }

    // Workload capacity score (0 - 25): lower active load ratio gives higher score
    const utilizationRatio = tech.maxCapacity > 0 ? tech.activeTicketCount / tech.maxCapacity : 1;
    const workloadScore = Math.max(0, Math.round((1 - Math.min(1, utilizationRatio)) * 25));

    // Critical priority bonus for high SLA compliance
    const qualityBonus =
      ticketInput.priority === 'Critical' && tech.slaCompliancePercent >= 93 ? 5 : 0;

    const totalScore =
      tech.availability === 'Offline' || tech.availability === 'On Leave'
        ? 0
        : availabilityScore + bestSkillMatch + deptScore + workloadScore + qualityBonus;

    const reasonParts = [];
    if (matchedSkills.length > 0) reasonParts.push(`Matched skill ${matchedSkills.join(', ')}`);
    if (deptScore > 0 && dept) reasonParts.push(`Dept ${dept.code}`);
    reasonParts.push(`Active load ${tech.activeTicketCount}/${tech.maxCapacity}`);
    reasonParts.push(`Status ${tech.availability}`);

    return {
      technicianId: tech.id,
      userId: tech.userId,
      name: user ? user.fullName : tech.userId,
      departmentName: dept ? dept.name : 'General',
      availability: tech.availability,
      activeTicketCount: tech.activeTicketCount,
      maxCapacity: tech.maxCapacity,
      score: totalScore,
      breakdown: {
        availabilityScore,
        skillScore: bestSkillMatch,
        deptScore,
        workloadScore,
        qualityBonus
      },
      reason: reasonParts.join(' · ')
    };
  });

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.activeTicketCount - b.activeTicketCount;
  });

  return candidates;
}

module.exports = {
  rankTechniciansForTicket
};
