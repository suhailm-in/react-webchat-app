import React, { useContext, useEffect, useState } from "react";
import "./LeftSidebar.css";
import assets from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import { toast } from "react-toastify";
import { db, logout } from "../../config/firebase";
import {
    arrayUnion,
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";

const LeftSidebar = () => {
    const {
        chatData,
        userData,
        chatUser,
        setChatUser,
        setMessagesId,
        messagesId,
        chatVisible,
        setChatVisible,
    } = useContext(AppContext);
    const [user, setUser] = useState(null);
    const [showSearch, setShowSearch] = useState(false);
    const navigate = useNavigate();

    const inputHandler = async (e) => {
        try {
            const input = e.target.value;

            if (input) {
                setShowSearch(true);
                const userRef = collection(db, "users");
                const q = query(
                    userRef,
                    where("username", "==", input.toLowerCase())
                );
                const querySnap = await getDocs(q);

                if (
                    !querySnap.empty &&
                    querySnap.docs[0].data().id !== userData.id
                ) {
                    const foundUser = querySnap.docs[0].data();
                    let userExist = chatData.some(
                        (u) => u.rId === foundUser.id
                    );
                    if (!userExist) setUser(foundUser);
                } else setUser(null);
            } else setShowSearch(false);
        } catch (error) {
            toast.error(error.message);
        }
    };

    const addChat = async () => {
        const messagesRef = collection(db, "messages");
        const chatsRef = collection(db, "chats");

        try {
            if (user.id === userData.id) return;

            const newMessageRef = doc(messagesRef);
            await setDoc(newMessageRef, {
                createAt: serverTimestamp(),
                messages: [],
            });

            const chatEntry = {
                messageId: newMessageRef.id,
                lastMessage: "",
                rId: user.id,
                updatedAt: Date.now(),
                messageSeen: true,
            };

            await updateDoc(doc(chatsRef, user.id), {
                chatsData: arrayUnion({ ...chatEntry, rId: userData.id }),
            });
            await updateDoc(doc(chatsRef, userData.id), {
                chatsData: arrayUnion(chatEntry),
            });

            setChat({
                ...chatEntry,
                userData: user,
            });

            setShowSearch(false);
            setChatVisible(true);
        } catch (error) {
            toast.error(error.message);
        }
    };

    const setChat = async (item) => {
        setMessagesId(item.messageId);
        setChatUser(item);
        const userChatsRef = doc(db, "chats", userData.id);
        const userChatsSnapshot = await getDoc(userChatsRef);
        const userChatsData = userChatsSnapshot.data();
        const chatIndex = userChatsData.chatsData.findIndex(
            (c) => c.messageId === item.messageId
        );
        if (chatIndex >= 0)
            userChatsData.chatsData[chatIndex].messageSeen = true;

        await updateDoc(userChatsRef, { chatsData: userChatsData.chatsData });
        setChatVisible(true);
    };

    const renderAvatar = (user) => {
        if (user.avatar) return user.avatar;
        if (user.name)
            return `https://ui-avatars.com/api/?name=${user.name}&background=3b82f6&color=fff`;
        return assets.avatar_icon;
    };

    useEffect(() => {
        const updateChatUserData = async () => {
            if (chatUser) {
                const userRef = doc(db, "users", chatUser.userData.id);
                const userSnap = await getDoc(userRef);
                const userData = userSnap.data();
                setChatUser((prev) => ({ ...prev, userData: userData }));
            }
        };
        updateChatUserData();
    }, [chatData]);

    return (
    <div className={`ls ${chatVisible ? "hidden" : ""}`}>
      <div className="ls-top">
        <div className="ls-nav">
          <div className="logo_div">
            <img className="logo" src={assets.logo_icon} alt="" />
            <h1>Webchat</h1>
          </div>
          
          <div className="menu">
            <img src={assets.menu_icon} alt="" />
            <div className="sub-menu">
              <p onClick={() => navigate("/profile")}>Edit Profile</p>
              <hr />
              <p onClick={() => logout()}>Logout</p>
            </div>
          </div>
        </div>

        <div className="ls-search">
          <img src={assets.search_icon} alt="" />
          <input onChange={inputHandler} type="text" placeholder="Search users..." />
        </div>
      </div>

      <div className="ls-list">
        {showSearch && user ? (
          <div onClick={addChat} className="friends add-user">
            <img src={renderAvatar(user)} alt="" />
            <p>{user.name || user.username}</p>
          </div>
        ) : (
          chatData.map((item, index) => (
            <div
              onClick={() => setChat(item)}
              key={index}
              className={`friends ${item.messageSeen || item.messageId === messagesId ? "" : "unread"}`}
            >
              <img src={renderAvatar(item.userData)} alt="" />
              <div>
                <p>{item.userData.name}</p>
                <span>{item.lastMessage.slice(0, 20)}</span>
                {/* <span className="time-stamp">{convertTimestamp(msg.createdAt)}</span> */}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LeftSidebar;
