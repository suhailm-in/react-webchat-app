import React, { useContext, useEffect, useState } from 'react'
import './ProfileUpdate.css'
import assets from '../../assets/assets'
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import upload from '../../lib/upload';
import { toast } from 'react-toastify';
import { AppContext } from '../../context/AppContext';

const ProfileUpdate = () => {

  const [image, setImage] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [uid, setUid] = useState("");
  const [prevImage, setPrevImage] = useState("");
  const { setUserData } = useContext(AppContext);
  const navigate = useNavigate();

  const profileUpdate = async (event) => {
    event.preventDefault();
    try {
      const docRef = doc(db, "users", uid);
      let imgUrl = prevImage;

      // Upload only if new image chosen
      if (image) {
        imgUrl = await upload(image);
        setPrevImage(imgUrl);
      }

      await updateDoc(docRef, {
        avatar: imgUrl || "",
        bio,
        name,
      });

      const snap = await getDoc(docRef);
      setUserData(snap.data());
      toast.success("Profile updated successfully!");
      navigate('/chat')
    } catch (error) {
      console.error(error);
      toast.error(error.message)
    }
  }

  useEffect(() => {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUid(user.uid);
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setName(data.name || "");
          setBio(data.bio || "");
          setPrevImage(data.avatar || "");
        }
      } else {
        navigate("/");
      }
    });
  }, [navigate]);

   const renderAvatar = () => {
    if (image) return URL.createObjectURL(image);
    if (prevImage) return prevImage;
    if (name) return `https://ui-avatars.com/api/?name=${name}&background=077EFF&color=fff`;
    return assets.avatar_icon;
  };

  return (
    <div className='profile'>
      <div className="profile-container">
        <form onSubmit={profileUpdate}>
          <h3>Profile details</h3>
          <label htmlFor="avatar" className="avatar-upload">
            <input onChange={(e) => setImage(e.target.files[0])} id='avatar' type="file" accept=".png, .jpg, .jpeg" hidden />
            <img src={renderAvatar()} alt="avatar" className="avatar-preview" />
            <span>Click to change photo</span>
          </label>
          <input onChange={(e) => setName(e.target.value)} value={name} placeholder="Your full name" type="text" required />
          <textarea onChange={(e) => setBio(e.target.value)} value={bio} placeholder="Write something about yourself..." rows={3} />
          <button type="submit">Save</button>
        </form>
      </div>
    </div>
  )
}

export default ProfileUpdate
