import { useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Project, Part, Folder, DEFAULT_PROJECT_SETTINGS } from '@/types';
import { useLocalStorage } from './useLocalStorage';

const createId = () => globalThis.crypto?.randomUUID?.() ?? uuidv4();

export function useProjects() {
  const [projects, setProjects] = useLocalStorage<Project[]>('cutmaster_projects', []);
  const [folders, setFolders] = useLocalStorage<Folder[]>('cutmaster_folders', []);

  // Kreiranje novog projekta
  const createProject = useCallback(
    (name: string, description?: string, folderId?: string, initial?: Pick<Project, 'parts' | 'settings'> & Partial<Pick<Project, 'furniturePlan' | 'manualPlan' | 'additionalCosts'>>) => {
      const newProject: Project = {
        id: createId(),
        name,
        description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        parts: initial?.parts ?? [],
        isFavorite: false,
        folderId,
        settings: { ...(initial?.settings ?? DEFAULT_PROJECT_SETTINGS) },
        furniturePlan: initial?.furniturePlan,
        manualPlan: initial?.manualPlan,
        additionalCosts: initial?.additionalCosts,
      };
      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    },
    [setProjects]
  );

  // Azuriranje projekta
  const updateProject = useCallback(
    (id: string, updates: Partial<Project>) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, ...updates, updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    [setProjects]
  );

  // Brisanje projekta
  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
    },
    [setProjects]
  );

  // Toggle favorit
  const toggleFavorite = useCallback(
    (id: string) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, isFavorite: !p.isFavorite } : p
        )
      );
    },
    [setProjects]
  );

  // Dodavanje komada u projekt
  const addPart = useCallback(
    (projectId: string, part: Omit<Part, 'id'>) => {
      const newPart: Part = { ...part, id: createId() };
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                parts: [...p.parts, newPart],
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      return newPart;
    },
    [setProjects]
  );

  // Azuriranje komada
  const updatePart = useCallback(
    (projectId: string, partId: string, updates: Partial<Part>) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                parts: p.parts.map((part) =>
                  part.id === partId ? { ...part, ...updates } : part
                ),
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
    },
    [setProjects]
  );

  // Brisanje komada
  const deletePart = useCallback(
    (projectId: string, partId: string) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                parts: p.parts.filter((part) => part.id !== partId),
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
    },
    [setProjects]
  );

  // Dupliranje komada
  const duplicatePart = useCallback(
    (projectId: string, partId: string) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const partToDuplicate = p.parts.find((part) => part.id === partId);
          if (!partToDuplicate) return p;
          
          const duplicatedPart: Part = {
            ...partToDuplicate,
            id: createId(),
          };
          
          return {
            ...p,
            parts: [...p.parts, duplicatedPart],
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [setProjects]
  );

  // Kreiranje foldera
  const createFolder = useCallback(
    (name: string, color?: string) => {
      const newFolder: Folder = { id: createId(), name, color };
      setFolders((prev) => [...prev, newFolder]);
      return newFolder;
    },
    [setFolders]
  );

  // Brisanje foldera
  const deleteFolder = useCallback(
    (id: string) => {
      setFolders((prev) => prev.filter((f) => f.id !== id));
      // Ukloni folder reference iz projekata
      setProjects((prev) =>
        prev.map((p) =>
          p.folderId === id ? { ...p, folderId: undefined } : p
        )
      );
    },
    [setFolders, setProjects]
  );

  // Dohvati projekt po ID-u
  const getProject = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects]
  );

  return {
    projects,
    folders,
    createProject,
    updateProject,
    deleteProject,
    toggleFavorite,
    addPart,
    updatePart,
    deletePart,
    duplicatePart,
    createFolder,
    deleteFolder,
    getProject,
  };
}
