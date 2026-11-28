import { configure } from '@testing-library/react'

// Le defaut de 1 s est trop juste quand toute la suite tourne en parallele.
configure({ asyncUtilTimeout: 3000 })
