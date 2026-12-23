const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const regNoRegex = /^[A-Za-z0-9]{6,20}$/;
const phoneRegex = /^\+?[0-9\s-]{10,16}$/;

function isValidOptionalUrl(val) {
  if (!val || !val.trim()) return true;
  try {
    const u = new URL(val.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateStep(step, form) {
  const errors = {};

  if (step === 1) {
    const p = form.personalInfo;
    if (!p.fullName.trim() || p.fullName.trim().length < 2) {
      errors['personalInfo.fullName'] = 'Please enter your full name.';
    }
    if (!p.collegeEmail.trim() || !emailRegex.test(p.collegeEmail.trim())) {
      errors['personalInfo.collegeEmail'] = 'Enter a valid college email address.';
    }
    if (p.personalEmail.trim() && !emailRegex.test(p.personalEmail.trim())) {
      errors['personalInfo.personalEmail'] = 'Enter a valid personal email address.';
    }
    if (!p.registerNumber.trim() || !regNoRegex.test(p.registerNumber.trim())) {
      errors['personalInfo.registerNumber'] = 'Register number must be 6–20 letters or digits.';
    }
    if (!p.phone.trim() || !phoneRegex.test(p.phone.trim())) {
      errors['personalInfo.phone'] = 'Enter a valid 10-digit phone number.';
    }
    if (!p.academicDepartment.trim() || p.academicDepartment.trim().length < 2) {
      errors['personalInfo.academicDepartment'] = 'Enter your department / branch.';
    }
    if (!p.academicYear.trim()) {
      errors['personalInfo.academicYear'] = 'Select your academic year.';
    }
  }

  if (step === 2) {
    const pref = form.preferences;
    if (!pref.firstDepartment) {
      errors['preferences.firstDepartment'] = 'Please select your first preferred department.';
    }
    if (pref.secondDepartment && pref.secondDepartment === pref.firstDepartment) {
      errors['preferences.secondDepartment'] = 'Choose a different second department.';
    }
  }

  if (step === 3) {
    const s = form.skillsExperience;
    if (!isValidOptionalUrl(s.githubUrl)) {
      errors['skillsExperience.githubUrl'] = 'Enter a valid http(s) GitHub URL.';
    }
    if (!isValidOptionalUrl(s.linkedinUrl)) {
      errors['skillsExperience.linkedinUrl'] = 'Enter a valid http(s) LinkedIn URL.';
    }
    if (!isValidOptionalUrl(s.portfolioUrl)) {
      errors['skillsExperience.portfolioUrl'] = 'Enter a valid http(s) portfolio URL.';
    }
  }

  if (step === 4) {
    const m = form.motivation;
    if (!m.whyJoin.trim() || m.whyJoin.trim().length < 20) {
      errors['motivation.whyJoin'] = 'Please write at least 20 characters explaining why you want to join.';
    }
    if (!m.contribution.trim() || m.contribution.trim().length < 15) {
      errors['motivation.contribution'] = 'Please write at least 15 characters on how you can contribute.';
    }
    if (!m.expectations.trim() || m.expectations.trim().length < 15) {
      errors['motivation.expectations'] = 'Please write at least 15 characters on what you expect to learn.';
    }
  }

  return errors;
}
