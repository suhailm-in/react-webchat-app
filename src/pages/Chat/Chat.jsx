import React, { useContext, useEffect, useState } from "react";
import "./Chat.css";
import LeftSidebar from "../../components/LeftSidebar/LeftSidebar";
import ChatBox from "../../components/ChatBox/ChatBox";
import { AppContext } from "../../context/AppContext";

const Chat = () => {
  const { chatData, userData, chatVisible } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (chatData && userData) setLoading(false);

    // detect screen size
    const handleResize = () => setIsMobile(window.innerWidth <= 668);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [chatData, userData]);

  return (
    <div className="chat">
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>Loading Chat...</p>
        </div>
      ) : (
        <div className="chat-container">
          {/* Desktop: show both */}
          {!isMobile && <LeftSidebar />}
          {!isMobile && <ChatBox />}

          {/* Mobile: conditional rendering */}
          {isMobile && !chatVisible && <LeftSidebar />}
          {isMobile && chatVisible && <ChatBox />}
        </div>
      )}
    </div>
  );
};

export default Chat;
