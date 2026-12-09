import { useEffect, useState } from 'react';
import { getPhoto } from '../db/storage.js';

export function usePhotoUrl(photoId, useThumb = true) {
  const [url, setUrl] = useState('');
  const [photoMeta, setPhotoMeta] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    if (!photoId) {
      setUrl('');
      setPhotoMeta(null);
      return () => {};
    }

    getPhoto(photoId)
      .then((record) => {
        if (!active || !record) return;
        const targetBlob = useThumb ? record.thumbBlob || record.blob : record.blob;
        if (!targetBlob) return;
        objectUrl = URL.createObjectURL(targetBlob);
        setUrl(objectUrl);
        setPhotoMeta({
          id: record.id,
          caption: record.caption || '',
          width: record.width || 0,
          height: record.height || 0,
        });
      })
      .catch(() => {
        if (active) {
          setUrl('');
        }
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [photoId, useThumb]);

  return { url, photoMeta };
}
