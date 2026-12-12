import { db, eq, organization, organizationmember, profile } from '@db/drizzle';

interface SeedOrganizationMember {
  testOrgId: string;
  adminUserId: string;
  studentUserId: string;
  enterpriseOrgId: string;
  enterpriseAdminUserId: string;
  enterpriseStudentUserId: string;
  earlyAdopterOrgId: string;
  earlyAdopterAdminUserId: string;
  earlyAdopterStudentUserId: string;
  selectedOrganizationId?: string;
}

export async function seedOrganizationMember({
  testOrgId,
  adminUserId,
  studentUserId,
  enterpriseOrgId,
  enterpriseAdminUserId,
  enterpriseStudentUserId,
  earlyAdopterOrgId,
  earlyAdopterAdminUserId,
  earlyAdopterStudentUserId,
  selectedOrganizationId
}: SeedOrganizationMember) {
  const existingOrgMembers = await db.select().from(organizationmember);
  const existingOrgMemberKeys = existingOrgMembers.map((om) => `${om.organizationId}-${om.profileId}`);

  const orgMembersToInsert = [
    {
      organizationId: testOrgId,
      roleId: 1, // ADMIN
      profileId: adminUserId,
      verified: false
    },
    {
      organizationId: testOrgId,
      roleId: 3, // STUDENT
      profileId: studentUserId,
      verified: false
    },
    {
      organizationId: enterpriseOrgId,
      roleId: 1, // ADMIN
      profileId: enterpriseAdminUserId,
      verified: false
    },
    {
      organizationId: enterpriseOrgId,
      roleId: 3, // STUDENT
      profileId: enterpriseStudentUserId,
      verified: false
    },
    {
      organizationId: earlyAdopterOrgId,
      roleId: 1, // ADMIN
      profileId: earlyAdopterAdminUserId,
      verified: false
    },
    {
      organizationId: earlyAdopterOrgId,
      roleId: 3, // STUDENT
      profileId: earlyAdopterStudentUserId,
      verified: false
    }
  ].filter(
    (organizationMemberToInsert) =>
      (!selectedOrganizationId || organizationMemberToInsert.organizationId === selectedOrganizationId) &&
      !existingOrgMemberKeys.includes(
        `${organizationMemberToInsert.organizationId}-${organizationMemberToInsert.profileId}`
      )
  );

  if (orgMembersToInsert.length > 0) {
    await db.insert(organizationmember).values(orgMembersToInsert);
    console.log(`   ✓ Inserted ${orgMembersToInsert.length} organization member(s)`);
  } else {
    console.log('   ✓ Organization members already exist, skipping');
  }

  const eastRiverOrgId = '2ef33d04-7131-47e4-a493-25729c2849aa';
  const eastRiverKey = `${eastRiverOrgId}-${adminUserId}`;
  if (existingOrgMemberKeys.includes(eastRiverKey)) return;

  const orgs = await db
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.id, eastRiverOrgId))
    .limit(1);
  const profiles = await db.select({ id: profile.id }).from(profile).where(eq(profile.id, adminUserId)).limit(1);
  if (!orgs[0] || !profiles[0]) return;

  await db.insert(organizationmember).values({
    organizationId: eastRiverOrgId,
    roleId: 1,
    profileId: adminUserId,
    verified: false
  });
}
