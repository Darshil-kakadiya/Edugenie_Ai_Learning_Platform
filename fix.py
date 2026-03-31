import sys

filepath = 'c:/Users/Admin/Documents/ai_tutor-master/app/components/AdvancedSmartLearningHub.tsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

target = """                              if (isCorrect) {
                                setOfflineQuizScore(prev => prev + 1);
                                setNotification({ message: '✨ Correct!', type: 'success' });
                              } else {
                                <div className="max-w-4xl mx-auto">
                                  <SubHeader
                                    title="Bilingual Mastery"
                                    subtitle="Bridges between English concepts and native cultural context"
                                    icon={Globe}
                                    colorClass="from-amber-400 to-orange-500"
                                  />"""

replacement = """                              if (isCorrect) {
                                setOfflineQuizScore(prev => prev + 1);
                                setNotification({ message: '✨ Correct!', type: 'success' });
                              } else {
                                setNotification({ message: `❌ Incorrect. The answer was ${offlineContent.offlineQuiz[offlineQuizIndex].correctAnswer}`, type: 'error' });
                              }
                            }}
                            className={`${variantClasses} border-2 p-6 rounded-2xl text-left transition-all group relative flex items-center gap-4`}
                          >
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 transition-all ${offlineQuizAnswered && isCorrect ? 'bg-green-500 text-white' :
                              offlineQuizAnswered && isSelected ? 'bg-red-500 text-white' :
                                'bg-slate-800 text-slate-500'
                              }`}>
                              {letter}
                            </div>
                            <span className="text-white font-bold">{option}</span>
                            {offlineQuizAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-500 absolute right-6" />}
                          </button>
                        );
                      })}
                    </div>

                    {offlineQuizAnswered && (
                      <div className="mt-8 flex justify-end animate-in fade-in slide-in-from-bottom-2">
                        <button
                          onClick={() => {
                            if (offlineQuizIndex < offlineContent.offlineQuiz.length - 1) {
                              setOfflineQuizIndex(prev => prev + 1);
                              setOfflineQuizAnswered(false);
                              setOfflineQuizSelectedAnswer(null);
                            } else {
                              setShowOfflineQuiz(false);
                            }
                          }}
                          className="px-8 py-4 bg-lime-500 hover:bg-lime-400 text-slate-900 rounded-2xl font-black uppercase tracking-widest transition-all flex items-center gap-3 shadow-lg shadow-lime-500/30"
                        >
                          {offlineQuizIndex < offlineContent.offlineQuiz.length - 1 ? (
                            <>Proceed to Next Segment <ChevronRight className="w-6 h-6" /></>
                          ) : (
                            <>Finalize Practice & Exit <CheckCircle2 className="w-6 h-6" /></>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      {/* MULTILINGUAL LEARNING */}
      {activeView === 'languages' && (
        <div className="max-w-4xl mx-auto">
          <SubHeader
            title="Bilingual Mastery"
            subtitle="Bridges between English concepts and native cultural context"
            icon={Globe}
            colorClass="from-amber-400 to-orange-500"
          />"""

if target in content:
    content = content.replace(target, replacement)
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Successfully patched 1 occurrence.")
else:
    print("Target not found.")
