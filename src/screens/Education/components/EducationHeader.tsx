import { IllustratedTabHeader } from '@/components/molecules/IllustratedTabHeader';

import { LearningArt } from './LearningArt';

export function EducationHeader({ exams }: { readonly exams: boolean }) {
  return (
    <IllustratedTabHeader title={'Học & Luyện\ntập HSK'}>
      <LearningArt
        art={exams ? 'clipboard' : 'skills'}
        style={{ width: '100%' }}
      />
    </IllustratedTabHeader>
  );
}

export default EducationHeader;
