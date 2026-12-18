export const calculateAnimalAge = (dateOfBirth: Date): string => {
  const birthDate =
    dateOfBirth instanceof Date
      ? dateOfBirth
      : new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();

  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();

  if (today.getDate() < birthDate.getDate()) {
    months--;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0 && months === 0) {
    return "Moins d'un mois";
  }

  const yearLabel = years > 0 ? `${years} an${years > 1 ? 's' : ''}` : '';
  const monthLabel = months > 0 ? `${months} mois` : '';

  if (years > 0 && months > 0) {
    return `${yearLabel} et ${monthLabel}`;
  }

  return yearLabel || monthLabel;
};
