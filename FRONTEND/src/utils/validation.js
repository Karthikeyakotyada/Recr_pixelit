const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const kluEmailRegex = /^[^\s@]+@klu\.ac\.in$/i;
const regNoRegex = /^\d{10,12}$/;
const phoneRegex = /^\d{10}$/;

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
    if (!p.collegeEmail.trim() || !kluEmailRegex.test(p.collegeEmail.trim())) {
      errors['personalInfo.collegeEmail'] = 'College email must end with @klu.ac.in.';
    }
    if (p.personalEmail.trim() && !emailRegex.test(p.personalEmail.trim())) {
      errors['personalInfo.personalEmail'] = 'Enter a valid personal email address.';
    }
    if (!p.registerNumber.trim() || !regNoRegex.test(p.registerNumber.trim())) {
      errors['personalInfo.registerNumber'] =
        'Register number must be 10 to 12 digits only (no letters or symbols).';
    }
    if (!p.phone.trim() || !phoneRegex.test(p.phone.trim())) {
      errors['personalInfo.phone'] =
        'Phone number must be exactly 10 digits only (no letters or symbols).';
    }
    if (!p.academicDepartment.trim() || p.academicDepartment.trim().length < 2) {
      errors['personalInfo.academicDepartment'] = 'Enter your department / branch.';
    }
    if (!['1st Year', '2nd Year'].includes(p.academicYear.trim())) {
      errors['personalInfo.academicYear'] = 'Only 1st Year and 2nd Year students can apply.';
    }
  }

  if (step === 2) {
    const pref = form.preferences;
    if (!pref.firstDepartment) {
      errors['preferences.firstDepartment'] = 'Please select your first preferred domain.';
    }
    if (pref.secondDepartment && pref.secondDepartment === pref.firstDepartment) {
      errors['preferences.secondDepartment'] = 'Choose a different second domain.';
    }
  }

  if (step === 3) {
    const s = form.skillsExperience;
    if (!isValidOptionalUrl(s.portfolioUrl)) {
      errors['skillsExperience.portfolioUrl'] = 'Enter a valid http(s) portfolio URL.';
    }
  }

  if (step === 4) {
    const m = form.motivation;
    if (!m.whyJoin.trim() || m.whyJoin.trim().length < 20) {
      errors['motivation.whyJoin'] =
        'Please write at least 20 characters on why you want to join and what you can contribute.';
    }
    if (!m.expectations.trim() || m.expectations.trim().length < 15) {
      errors['motivation.expectations'] = 'Please write at least 15 characters on what you expect to learn.';
    }
  }

  return errors;
}
