import React, { useContext, useEffect, useRef, useState } from "react";
import { ArrowLeft, EllipsisVertical } from 'lucide-react';
import "./ChatBox.css";
import assets from "../../assets/assets";
import { AppContext } from "../../context/AppContext";
import {
    arrayUnion,
    doc,
    getDoc,
    onSnapshot,
    updateDoc,
} from "firebase/firestore";
import { db } from "../../config/firebase";
import { toast } from "react-toastify";
import upload from "../../lib/upload";

const ChatBox = () => {
    const {
        userData,
        messagesId,
        chatUser,
        messages,
        setMessages,
        chatVisible,
        setChatVisible,
    } = useContext(AppContext);
    const [input, setInput] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const scrollEnd = useRef();

    const renderAvatar = (user) => {
        if (user.avatar) return user.avatar;
        if (user.name)
            return `https://ui-avatars.com/api/?name=${user.name}&background=E0E7FF&color=3B82F6`;
        return assets.avatar_icon;
    };

    const sendMessage = async () => {
        try {
            if (input && messagesId) {
                await updateDoc(doc(db, "messages", messagesId), {
                    messages: arrayUnion({
                        sId: userData.id,
                        text: input,
                        createdAt: new Date(),
                    }),
                });

                const userIDs = [chatUser.rId, userData.id];

                userIDs.forEach(async (id) => {
                    const userChatsRef = doc(db, "chats", id);
                    const userChatsSnapshot = await getDoc(userChatsRef);

                    if (userChatsSnapshot.exists()) {
                        const userChatsData = userChatsSnapshot.data();
                        const chatIndex = userChatsData.chatsData.findIndex(
                            (c) => c.messageId === messagesId
                        );
                        userChatsData.chatsData[chatIndex].lastMessage = input;
                        userChatsData.chatsData[chatIndex].updatedAt =
                            Date.now();
                        if (
                            userChatsData.chatsData[chatIndex].rId ==
                            userData.id
                        ) {
                            userChatsData.chatsData[
                                chatIndex
                            ].messageSeen = false;
                        }
                        await updateDoc(userChatsRef, {
                            chatsData: userChatsData.chatsData,
                        });
                    }
                });
            }
        } catch (error) {
            toast.error(error.message);
        }

        setInput("");
    };

    const convertTimestamp = (timestamp) => {
        let date = timestamp.toDate();
        const hour = date.getHours();
        const minute = date.getMinutes();
        if (hour > 12) {
            date = hour - 12 + ":" + minute + " PM";
        } else {
            date = hour + ":" + minute + " AM";
        }
        return date;
    };

    const sendImage = async (e) => {
        const fileUrl = await upload(e.target.files[0]);

        if (fileUrl && messagesId) {
            await updateDoc(doc(db, "messages", messagesId), {
                messages: arrayUnion({
                    sId: userData.id,
                    image: fileUrl,
                    createdAt: new Date(),
                }),
            });

            const userIDs = [chatUser.rId, userData.id];

            userIDs.forEach(async (id) => {
                const userChatsRef = doc(db, "chats", id);
                const userChatsSnapshot = await getDoc(userChatsRef);

                if (userChatsSnapshot.exists()) {
                    const userChatsData = userChatsSnapshot.data();
                    const chatIndex = userChatsData.chatsData.findIndex(
                        (c) => c.messageId === messagesId
                    );
                    userChatsData.chatsData[chatIndex].lastMessage = "Image";
                    userChatsData.chatsData[chatIndex].updatedAt = Date.now();
                    await updateDoc(userChatsRef, {
                        chatsData: userChatsData.chatsData,
                    });
                }
            });
        }
    };

    useEffect(() => {
        scrollEnd.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (messagesId) {
            const unSub = onSnapshot(doc(db, "messages", messagesId), (res) => {
                setMessages(res.data().messages.reverse());
            });
            return () => {
                unSub();
            };
        }
    }, [messagesId]);

    return chatUser ? (
        <div className={`chat-box ${chatVisible ? "" : "hidden"}`}>
            <div className="chat-user">
                <ArrowLeft className="arrow" onClick={() => setChatVisible(false)} />
                <img src={renderAvatar(chatUser.userData)} alt="" />
                <p>
                    {chatUser.userData.name || chatUser.userData.username}
                    {Date.now() - chatUser.userData.lastSeen <= 70000 ? (
                        <img className="dot" src={assets.green_dot} alt="" />
                    ) : null}
                </p>
                <img src={assets.menu_icon} alt="" />
                <EllipsisVertical className="three-dot" onClick={() => setMenuOpen((prev) => !prev)} />
                    {menuOpen && (
          <div className="chat-menu">
            <p onClick={() => alert("View Profile clicked")}>View Profile</p>
            <p onClick={() => alert("Media clicked")}>View Media</p>
            {/* <p onClick={() => alert("Block clicked")}>Block User</p>
            <p onClick={() => alert("Delete Chat clicked")}>Delete Chat</p> */}
          </div>
        )}
            </div>
            <div className="chat-msg">
                <div ref={scrollEnd}></div>
                {messages.map((msg, index) => {
                    return (
                        <div
                            key={index}
                            className={
                                msg.sId === userData.id ? "s-msg" : "r-msg"
                            }
                        >
                            {msg["image"] ? (
                                <img
                                    className="msg-img"
                                    src={msg["image"]}
                                    alt=""
                                />
                            ) : (
                                <p className="msg">{msg["text"]}</p>
                            )}
                            <div>
                                {/* <img
                                    src={
                                        msg.sId === userData.id
                                            ? userData.avatar
                                            : chatUser.userData.avatar
                                    }
                                    alt=""
                                /> */}
                                <span className="time-stamp">{convertTimestamp(msg.createdAt)}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
			
            <div className="chat-input">
                <input
                    onKeyDown={(e) =>
                        e.key === "Enter" ? sendMessage() : null
                    }
					// onKeyDown={(e)=>e.key==="Enter" && sendMessage()}
                    onChange={(e) => setInput(e.target.value)}
                    value={input}
                    type="text"
                    placeholder="Type a message..."
                />
                <input
                    onChange={sendImage}
                    type="file"
                    id="image"
                    accept="image/png, image/jpeg"
                    hidden
                />
                <label htmlFor="image">
                    <img src={assets.gallery_icon} alt="" />
                </label>
                <img onClick={sendMessage} src={assets.send_button} alt="" />
            </div>
        </div>
    ) : (
        <div className={`chat-welcome ${chatVisible ? "" : "hidden"}`}>
            <img src={assets.logo_icon} alt="" />
            <p>Start chatting instantly!</p>
        </div>
    );
};

export default ChatBox;
