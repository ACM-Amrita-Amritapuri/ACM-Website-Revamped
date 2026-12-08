export interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  department: string;
  photo: string;
}

const ROLE_PRIORITY: Record<string, number> = {
  Chairperson: 0,
  "Faculty Sponsor": 1,
  "Executive Committee Member": 2,
};

/**
 * Sorts faculty from highest chapter/academic role to lower roles while
 * preserving the original relative order for equivalent designations.
 */
export function sortFacultyByHierarchy(
  members: FacultyMember[],
): FacultyMember[] {
  return members
    .map((member, index) => ({ member, index }))
    .sort((a, b) => {
      const rankA = ROLE_PRIORITY[a.member.designation] ?? 99;
      const rankB = ROLE_PRIORITY[b.member.designation] ?? 99;
      if (rankA !== rankB) return rankA - rankB;
      return a.index - b.index;
    })
    .map(({ member }) => member);
}

/**
 * Existing ACM Amritapuri faculty records ordered by professional role hierarchy:
 * Chairperson -> Faculty Sponsor -> Executive Committee Members.
 */
export const FACULTY_DATA: FacultyMember[] = sortFacultyByHierarchy([
  {
    id: "jyothisha-nair",
    name: "Dr. Jyothisha Nair",
    designation: "Chairperson",
    department: "ACM Amritapuri",
    photo: "/team/jyothishanair.webp",
  },
  {
    id: "p-k-binu",
    name: "Mr. P.K Binu",
    designation: "Faculty Sponsor",
    department: "ACM Amritapuri",
    photo: "/team/binupk.webp",
  },
  {
    id: "swaminathan-j",
    name: "Dr. Swaminathan J",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/swaminathanj.webp",
  },
  {
    id: "geetha-m",
    name: "Dr. Geetha M",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/geethamam.webp",
  },
  {
    id: "gopakumar-g",
    name: "Dr. Gopakumar G",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/gopakumarg.webp",
  },
  {
    id: "lekshmi-s-nair",
    name: "Dr. Lekshmi S. Nair",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/lakshmi_mam.webp",
  },
  {
    id: "shalu-murali",
    name: "Shalu Murali",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/shalu_sir.webp",
  },
  {
    id: "priya-m",
    name: "Priya M",
    designation: "Executive Committee Member",
    department: "ACM Amritapuri",
    photo: "/team/priyamam.webp",
  },
]);
